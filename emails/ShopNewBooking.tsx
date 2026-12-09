import { Button, Link, Section, Text } from "@react-email/components";
import { Layout, button, ghost, h1, label, p, value } from "./Layout";
import { BookingDetails } from "./BookingDetails";
import type { EmailBooking } from "./types";

export default function ShopNewBooking({ b }: { b: EmailBooking }) {
  return (
    <Layout
      preview={`Νέο ραντεβού: ${b.firstName} ${b.lastName} · ${b.dayLabel} ${b.time}`}
      footer={{ address: b.address, phone: b.shopPhone, siteUrl: b.siteUrl }}
    >
      <Text style={h1}>Νέο ραντεβού</Text>
      <Text style={p}>
        {b.firstName} {b.lastName} έκλεισε ραντεβού με τον/την <strong>{b.barber}</strong>.
      </Text>
      <BookingDetails b={b} />
      <Text style={label}>Πελάτης</Text>
      <Text style={value}>
        {b.firstName} {b.lastName}
      </Text>
      <Text style={label}>Τηλέφωνο</Text>
      <Text style={value}>
        <Link href={`tel:${b.phoneTel}`} style={{ color: "#0a0a0a" }}>
          {b.phone}
        </Link>
      </Text>
      {b.email && (
        <>
          <Text style={label}>Email</Text>
          <Text style={value}>{b.email}</Text>
        </>
      )}
      {b.note && (
        <>
          <Text style={label}>Σημείωση</Text>
          <Text style={{ ...value, fontWeight: 400 }}>{b.note}</Text>
        </>
      )}
      <Section style={{ marginTop: 16 }}>
        <Button href={`tel:${b.phoneTel}`} style={button}>
          Κλήση πελάτη
        </Button>{" "}
        <Button href={b.adminUrl} style={ghost}>
          Άνοιγμα admin
        </Button>
      </Section>
    </Layout>
  );
}
