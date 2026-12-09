import { Button, Link, Section, Text } from "@react-email/components";
import { Layout, button, colors, ghost, h1, p } from "./Layout";
import { BookingDetails } from "./BookingDetails";
import type { EmailBooking } from "./types";

export default function CustomerConfirmation({ b }: { b: EmailBooking }) {
  return (
    <Layout
      preview={`Το ραντεβού σου επιβεβαιώθηκε · ${b.dayLabel} ${b.time}`}
      footer={{ address: b.address, phone: b.shopPhone, siteUrl: b.siteUrl }}
    >
      <Text style={h1}>Σε περιμένουμε, {b.firstName}.</Text>
      <Text style={p}>Το ραντεβού σου στο WISP επιβεβαιώθηκε.</Text>
      <BookingDetails b={b} />
      <Text style={p}>
        <strong>Διεύθυνση:</strong> {b.address}
        <br />
        <Link href={b.mapUrl} style={{ color: colors.ink }}>
          Οδηγίες στον χάρτη →
        </Link>
      </Text>
      <Section style={{ margin: "8px 0 24px" }}>
        <Button href={b.icsUrl} style={button}>
          Προσθήκη στο ημερολόγιο
        </Button>
      </Section>
      <Text style={{ ...p, fontSize: 13, color: colors.fog }}>
        Δεν μπορείς να έρθεις; Ακύρωσε έως 2 ώρες πριν, για να δοθεί η ώρα σε κάποιον άλλον. Για αλλαγή
        τηλεφώνησε στο{" "}
        <Link href={`tel:${b.shopPhoneTel}`} style={{ color: colors.fog }}>
          {b.shopPhone}
        </Link>
        .
      </Text>
      <Button href={b.cancelUrl} style={{ ...ghost, fontSize: 12, padding: "10px 16px" }}>
        Ακύρωση ραντεβού
      </Button>
    </Layout>
  );
}
