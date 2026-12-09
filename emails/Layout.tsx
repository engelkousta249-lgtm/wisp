import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

/** Brand frame: black header wordmark, white card, monochrome footer. */
export const colors = { ink: "#0a0a0a", paper: "#ffffff", fog: "#6b6b6b", line: "#e5e5e5", soft: "#f5f5f4" };
const font = "Helvetica Neue, Helvetica, Arial, sans-serif";

export function Layout({ preview, children, footer }: { preview: string; children: ReactNode; footer: { address: string; phone: string; siteUrl: string } }) {
  return (
    <Html lang="el">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.soft, margin: 0, padding: "24px 0", fontFamily: font }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", backgroundColor: colors.paper, border: `1px solid ${colors.line}` }}>
          <Section style={{ backgroundColor: colors.ink, padding: "28px 32px" }}>
            <Text style={{ margin: 0, color: "#fff", fontSize: 30, letterSpacing: 6, fontWeight: 800, lineHeight: "30px" }}>
              WISP<span style={{ color: "#9a9a9a", fontWeight: 300 }}> ✕</span>
            </Text>
            <Text style={{ margin: "6px 0 0", color: "#bdbdbd", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>
              crafted for men
            </Text>
          </Section>
          <Section style={{ padding: "32px" }}>{children}</Section>
          <Hr style={{ borderColor: colors.line, margin: 0 }} />
          <Section style={{ padding: "20px 32px" }}>
            <Text style={{ margin: 0, color: colors.fog, fontSize: 12, lineHeight: "18px" }}>
              WISP · {footer.address}
              <br />
              {footer.phone} · <Link href={footer.siteUrl} style={{ color: colors.fog }}>{footer.siteUrl.replace(/^https?:\/\//, "")}</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const h1 = { margin: "0 0 8px", fontSize: 26, lineHeight: "30px", color: colors.ink, fontWeight: 800, letterSpacing: 0.5 } as const;
export const p = { margin: "0 0 16px", fontSize: 15, lineHeight: "23px", color: "#262626" } as const;
export const label = { margin: 0, fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: "uppercase" as const };
export const value = { margin: "2px 0 14px", fontSize: 16, color: colors.ink, fontWeight: 600 } as const;
export const button = {
  backgroundColor: colors.ink,
  color: "#fff",
  padding: "14px 22px",
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: 1,
  textDecoration: "none",
  display: "inline-block",
} as const;
export const ghost = { ...button, backgroundColor: "#fff", color: colors.ink, border: `1px solid ${colors.ink}` } as const;
