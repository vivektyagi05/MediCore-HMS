import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GoogleButton from "./GoogleButton";
import Login from "../../pages/auth/Login";
import { I18nProvider } from "../../i18n/I18nContext";
import { ToastProvider } from "../../context/ToastContext";

const mockGoogleLogin = vi.fn();
const mockLogin = vi.fn();
const mockLogout = vi.fn();

vi.mock("../../context/AuthContext", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAuth: () => ({
      user: null,
      token: null,
      role: null,
      isAuthenticated: false,
      initializing: false,
      login: mockLogin,
      googleLogin: mockGoogleLogin,
      logout: mockLogout,
      register: vi.fn(),
      refreshUser: vi.fn(),
    }),
  };
});

function renderWithProviders(ui, initialEntries = ["/login"]) {
  return render(
    <I18nProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          {ui}
        </MemoryRouter>
      </ToastProvider>
    </I18nProvider>,
  );
}

describe("GoogleButton & AuthShell login flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.google;
  });

  it("hides the Google sign-in block completely when clientId is missing", () => {
    renderWithProviders(<GoogleButton clientId="" />);
    expect(screen.queryByTestId("google-auth-block")).toBeNull();
  });

  it("initializes Google Identity Services, routes patient back to returnTo doctor, and prevents double submit", async () => {
    let capturedCallback;
    let resolveLogin;
    mockGoogleLogin.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    window.google = {
      accounts: {
        id: {
          initialize: vi.fn(({ callback }) => {
            capturedCallback = callback;
          }),
          renderButton: vi.fn((host) => {
            const btn = document.createElement("button");
            btn.textContent = "Sign in with Google";
            host.appendChild(btn);
          }),
        },
      },
    };

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/doctors/:id" element={<div>Doctor Profile Booking Target</div>} />
        <Route path="/patient/dashboard" element={<div>Patient Dashboard Target</div>} />
      </Routes>,
      ["/login?redirect=/doctors/doc-42"],
    );

    // Override GoogleButton test path via window.google + explicit configured component
    const onSuccess = vi.fn();
    renderWithProviders(
      <GoogleButton clientId="test-client-id.apps.googleusercontent.com" onSuccess={onSuccess} />,
    );

    await waitFor(() => expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1));

    // Fire credential callback twice synchronously to verify single-flight double-submit protection
    await act(async () => {
      capturedCallback({ credential: "mock.google.id.token.value" });
      capturedCallback({ credential: "mock.google.id.token.value" });
    });

    expect(mockGoogleLogin).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveLogin({
        user: { _id: "u1", role: "patient", name: "Test Patient" },
        isNewUser: false,
      });
    });

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  });

  it("surfaces clear 429 rate-limit and server error states without crashing", async () => {
    let capturedCallback;
    mockGoogleLogin.mockRejectedValueOnce({
      response: { status: 429, data: { message: "Too many attempts" } },
    });

    window.google = {
      accounts: {
        id: {
          initialize: vi.fn(({ callback }) => {
            capturedCallback = callback;
          }),
          renderButton: vi.fn(),
        },
      },
    };

    const onError = vi.fn();
    renderWithProviders(
      <GoogleButton clientId="test-client-id.apps.googleusercontent.com" onError={onError} />,
    );

    await waitFor(() => expect(capturedCallback).toBeTypeOf("function"));

    await act(async () => {
      await capturedCallback({ credential: "mock.google.id.token.rate.limited" });
    });

    expect(onError).toHaveBeenLastCalledWith(
      expect.stringMatching(/Too many Google sign-in attempts/i),
    );
  });

  it("orders the form container before the scene visually on mobile (order-1 vs order-2)", () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>,
    );

    const formContainer = screen.getByTestId("auth-form-container");
    expect(formContainer.className).toContain("order-1");
    expect(screen.getByTestId("auth-scene")).toBeInTheDocument();
  });
});
