import { forwardRef, InputHTMLAttributes } from "react";
import classes from "./TextField.module.css";

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextField({ className = "", ...props }, ref) {
    return <input ref={ref} className={`${classes.field} ${className}`} {...props} />;
  },
);
