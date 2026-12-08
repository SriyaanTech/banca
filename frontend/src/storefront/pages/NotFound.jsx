import { Link } from "react-router-dom";
import { useTitle } from "../components/Layout";

export default function NotFound() {
  useTitle("Page not found | Banca Services");
  return (
    <main id="main" className="container">
      <div className="not-found">
        <b>404</b>
        <h1 className="page-title">We couldn't find that page</h1>
        <p className="muted">The link may be old or mistyped.</p>
        <div className="hero-actions" style={{ justifyContent: "center" }}>
          <Link className="btn" to="/">Go to home</Link>
          <Link className="btn btn-ghost" to="/gift-cards">Shop gift cards</Link>
        </div>
      </div>
    </main>
  );
}
