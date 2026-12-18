import Input from "./Input";

/**
 * Tokenized clinical date input built on top of shared Input.
 */
function DatePicker({ type = "date", ...props }) {
  return <Input type={type} {...props} />;
}

export default DatePicker;
