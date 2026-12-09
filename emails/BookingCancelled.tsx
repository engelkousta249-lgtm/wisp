import { Button, Text } from "@react-email/components";
import { Layout, button, h1, p } from "./Layout";
import { BookingDetails } from "./BookingDetails";
import type { EmailBooking } from "./types";

export default function BookingCancelled({
  b,
  audience,
  by,
}: {
  b: EmailBooking;
  audience: "shop" | "customer";
  by: "customer" | "shop";
}) {
  const shop = audience === "shop";
  return (
    <Layout
      preview={`Ακύρωση ραντεβού · ${b.dayLabel} ${b.time}`}
      footer={{ address: b.address, phone: b.shopPhone, siteUrl: b.siteUrl }}
    >
      <Text style={h1}>Ακύρωση ραντεβού</Text>
      <Text style={p}>
        {shop
          ? `${b.firstName} ${b.lastName} (${b.phone}) ${by === "customer" ? "ακύρωσε" : "ακυρώθηκε από το admin"}. Η ώρα είναι ξανά διαθέσιμη.`
          : by === "customer"
            ? `${b.firstName}, το ραντεβού σου ακυρώθηκε όπως ζήτησες.`
            : `${b.firstName}, δυστυχώς το ραντεβού σου ακυρώθηκε από το κατάστημα. Τηλεφώνησέ μας στο ${b.shopPhone} για νέα ώρα.`}
      </Text>
      <BookingDetails b={b} strike />
      {!shop && (
        <Button href={`${b.siteUrl}/#booking`} style={button}>
          Κλείσε νέο ραντεβού
        </Button>
      )}
    </Layout>
  );
}
