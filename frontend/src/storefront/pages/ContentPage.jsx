/* About Us and policy pages.
The text comes from Admin → Content (/api/pages/:slug). */

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, useStore } from "../store";
import { money } from "../format";
import { useTitle } from "../components/Layout";
import NotFound from "./NotFound";

const escHtml = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

export function fillTokens(html, s) {
  const values = {
    STORE_NAME: s.storeName || "Banca Services",
    LEGAL_NAME: s.legalName || s.storeName || "Banca Services",
    GSTIN: s.gstin || "—",
    ADDRESS: s.address || "—",
    EMAIL: s.email
      ? `<a href="mailto:${escHtml(s.email)}">${escHtml(s.email)}</a>`
      : "the contact form",
    PHONE: s.phone || "—",
    SUPPORT_HOURS: s.supportHours || "business hours",
    SHIPPING_FEE: money(s.shippingFee || 0),
    FREE_SHIPPING_ABOVE: money(s.freeShippingAbove || 0),
  };

  return String(html || "").replace(
    /\{\{([A-Z_]+)\}\}/g,
    (m, k) =>
      k in values
        ? k === "EMAIL"
          ? values[k]
          : escHtml(values[k])
        : m
  );
}

/* Disable removed pages */

const disabledPages = [
  "utility-services",
  "bill-payment",
  "prepaid-recharge",
];

/* Remove utility cards from saved About Us HTML */

function cleanPageContent(html, slug) {
  const content = String(html || "");

  if (slug !== "about-us") {
    return content;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(content, "text/html");

  doc.querySelectorAll(".info-cards a").forEach((link) => {
    const href = link.getAttribute("href") || "";
    const text = link.textContent.toLowerCase();

    const pathname = href
      .split(/[?#]/)[0]
      .replace(/\/+$/, "")
      .replace(/\.html$/i, "")
      .toLowerCase();

    if (
      disabledPages.some(
        (page) =>
          pathname === page ||
          pathname.endsWith(`/${page}`)
      ) ||
      text.includes("utility guides") ||
      text.includes("utility services") ||
      text.includes("bill payment guide") ||
      text.includes("prepaid recharge")
    ) {
      link.remove();
    }
  });

  return doc.body.innerHTML;
}

export default function ContentPage({
  slug: fixed,
  policy = false
}) {
  const params = useParams();

  const slug = (
    fixed || String(params.slug || "")
  ).replace(/\.html$/i, "");

  const isDisabled = disabledPages.includes(
    slug.toLowerCase()
  );

  const navigate = useNavigate();
  const settings = useStore().settings();

  const [page, setPage] = useState(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;

    setPage(undefined);
    setError("");

    if (isDisabled) {
      setPage(null);
      return;
    }

    api(`/pages/${encodeURIComponent(slug)}`)
      .then((p) => {
        if (live) setPage(p);
      })
      .catch((e) => {
        if (!live) return;

        if (/not found/i.test(e.message)) {
          setPage(null);
        } else {
          setError(e.message);
        }
      });

    return () => {
      live = false;
    };
  }, [slug, isDisabled]);

  useTitle(
    page && !isDisabled
      ? `${page.title} | Banca Services`
      : null
  );

  useEffect(() => {
    if (!page || isDisabled) return;

    const meta = document.querySelector(
      'meta[name="description"]'
    );

    if (meta) {
      meta.setAttribute(
        "content",
        slug === "about-us"
          ? "Get to know Banca Services and our thoughtful approach to gift cards and greeting cards."
          : page.metaDescription ||
            page.meta_description ||
            page.title
      );
    }
  }, [page, slug, isDisabled]);

  /* Internal links open without reloading the page */

  const onClick = (e) => {
    const a = e.target.closest("a[href]");

    if (
      !a ||
      a.target ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.button !== 0
    ) {
      return;
    }

    const href = a.getAttribute("href");

    if (
      !href.startsWith("/") ||
      href.startsWith("//") ||
      href.startsWith("/api/") ||
      href.startsWith("/uploads/") ||
      href.startsWith("/admin")
    ) {
      return;
    }

    e.preventDefault();
    navigate(href);
  };

  if (isDisabled || page === null) {
    return <NotFound />;
  }

  return (
    <main id="main" className="container">
      <div className="page-head">
        <p className="crumbs">
          <Link to="/">Home</Link>
          {policy ? " / Policies" : null}
        </p>

        <h1 className="page-title">
          {page?.title || " "}
        </h1>
      </div>

      {error ? (
        <p className="notice notice-err">
          {error}
        </p>
      ) : page === undefined ? (
        <p className="loading">Loading…</p>
      ) : (
        <article
          className="prose"
          onClick={onClick}
          dangerouslySetInnerHTML={{
            __html: fillTokens(
              cleanPageContent(page.body, slug),
              settings
            ),
          }}
        />
      )}
    </main>
  );
}