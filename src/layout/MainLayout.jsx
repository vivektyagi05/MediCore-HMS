import "../public/theme/tokens.css";
import "../public/theme/typography.css";
import { Outlet } from "react-router-dom";
import PublicHeader from "../public/layout/PublicHeader";
import PublicFooter from "../public/layout/PublicFooter";

function MainLayout() {
  return (
    <div className="public-page min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

export default MainLayout;
