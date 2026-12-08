import { Link } from "react-router-dom";

/** Router link for addresses on this site, plain <a> for outside links */
export default function SmartLink({ to, children, ...rest }) {
  const href = String(to || "/");
  if (/^(https?:)?\/\//i.test(href) || /^(mailto|tel):/i.test(href)) {
    return <a href={href} {...rest} {...(/^(https?:)?\/\//i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
  }
  return <Link to={href} {...rest}>{children}</Link>;
}
