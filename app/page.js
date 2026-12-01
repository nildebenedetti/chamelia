import Image from "next/image";

export default function Home() {
  return (
    <div
      className="d-flex flex-column flex-fill align-items-center justify-content-center font-sans"
      style={{ backgroundColor: "var(--bg-zinc-50, #fafafa)" }}
    >
      <main
        className="d-flex flex-column w-100 justify-content-between py-5 px-4 px-sm-5 align-items-center align-items-sm-start"
        style={{
          maxWidth: "48rem",
          flex: "1 1 0%",
          backgroundColor: "var(--bg-card, #ffffff)",
        }}
      >
        <Image
          src="/next.svg"
          alt="Next.js logo"
          width={100}
          height={20}
          priority
          style={{ height: "1.25rem", width: "100px" }}
        />
        <div className="d-flex flex-column align-items-center align-items-sm-start text-center text-sm-start gap-4">
          <h1
            className="fw-semibold"
            style={{
              maxWidth: "20rem",
              fontSize: "1.875rem",
              lineHeight: "2.5rem",
              letterSpacing: "-0.025em",
              color: "var(--text-primary, #0a0a0a)",
            }}
          >
            To get started, edit the{" "}
            <code
              className="px-2 py-1 rounded"
              style={{
                backgroundColor: "var(--code-bg, rgba(0, 0, 0, 0.06))",
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "0.9em",
              }}
            >
              page.js
            </code>{" "}
            file.
          </h1>
          <p
            style={{
              maxWidth: "28rem",
              fontSize: "1.125rem",
              lineHeight: "2rem",
              color: "var(--text-secondary, #52525b)",
            }}
          >
            Looking for a starting point or more instructions? Head over to{" "}
            <a
              href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              className="fw-medium text-decoration-none"
              style={{ color: "var(--text-primary, #0a0a0a)" }}
            >
              Templates
            </a>{" "}
            or the{" "}
            <a
              href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              className="fw-medium text-decoration-none"
              style={{ color: "var(--text-primary, #0a0a0a)" }}
            >
              Learning
            </a>{" "}
            center.
          </p>
        </div>
        <div
          className="d-flex flex-column flex-sm-row gap-3 fw-medium"
          style={{ fontSize: "1rem" }}
        >
          <a
            className="d-flex align-items-center justify-content-center gap-2 rounded-pill px-4 text-decoration-none"
            style={{
              height: "3rem",
              minWidth: "158px",
              backgroundColor: "var(--foreground, #171717)",
              color: "var(--background, #ffffff)",
              transition: "background-color 150ms ease",
            }}
            href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              src="/vercel.svg"
              alt="Vercel logomark"
              width={16}
              height={14}
              style={{ height: "14px", width: "1rem" }}
            />
            Deploy Now
          </a>
          <a
            className="d-flex align-items-center justify-content-center rounded-pill px-4 text-decoration-none"
            style={{
              height: "3rem",
              minWidth: "158px",
              border: "1px solid var(--border-subtle, rgba(0, 0, 0, 0.08))",
              color: "inherit",
              transition: "background-color 150ms ease, border-color 150ms ease",
            }}
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}