import { getCustomers } from "@/lib/admin-data";
import { AdminHeader } from "../AdminHeader";
import { Customers } from "./Customers";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  try {
    const customers = await getCustomers();
    return <Customers initial={customers} />;
  } catch (e) {
    console.error("[admin] customers", e);
    return (
      <main className="mx-auto max-w-3xl px-4 pt-3">
        <AdminHeader title="Πελάτες" />
        <p className="mt-6 border border-danger/40 bg-danger/10 p-4 text-base text-danger">Πρόβλημα σύνδεσης με τη βάση. Δοκίμασε ξανά.</p>
      </main>
    );
  }
}
