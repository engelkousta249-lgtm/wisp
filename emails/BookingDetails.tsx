import { Column, Row, Section, Text } from "@react-email/components";
import { colors, label, value } from "./Layout";
import type { EmailBooking } from "./types";

/** Date / time / barber / services / total block, shared by all templates. */
export function BookingDetails({ b, strike = false }: { b: EmailBooking; strike?: boolean }) {
  const deco = strike ? ({ textDecoration: "line-through" } as const) : {};
  return (
    <Section style={{ border: `1px solid ${colors.line}`, padding: "20px 20px 6px", margin: "8px 0 24px" }}>
      <Row>
        <Column>
          <Text style={label}>Ημερομηνία</Text>
          <Text style={{ ...value, ...deco }}>{b.dayLabel}</Text>
        </Column>
      </Row>
      <Row>
        <Column>
          <Text style={label}>Ώρα</Text>
          <Text style={{ ...value, ...deco }}>{b.time}</Text>
        </Column>
        <Column>
          <Text style={label}>Barber</Text>
          <Text style={value}>{b.barber}</Text>
        </Column>
      </Row>
      {b.plan && (
        <Row>
          <Column>
            <Text style={label}>{b.party} άτομα</Text>
            <Text style={{ ...value, ...deco }}>{b.plan}</Text>
          </Column>
        </Row>
      )}
      <Text style={label}>Υπηρεσίες</Text>
      {b.services.map((s, i) => (
        <Row key={i}>
          <Column>
            <Text style={{ margin: "4px 0", fontSize: 15, color: colors.ink }}>{s.name}</Text>
          </Column>
          <Column align="right">
            <Text style={{ margin: "4px 0", fontSize: 15, color: colors.ink }}>{s.price}</Text>
          </Column>
        </Row>
      ))}
      <Row style={{ borderTop: `1px solid ${colors.line}`, marginTop: 8 }}>
        <Column>
          <Text style={{ margin: "10px 0 14px", fontSize: 15, fontWeight: 700 }}>Σύνολο</Text>
        </Column>
        <Column align="right">
          <Text style={{ margin: "10px 0 14px", fontSize: 18, fontWeight: 800 }}>{b.total}</Text>
        </Column>
      </Row>
    </Section>
  );
}
