// A typed order service: the same program as typed.mamba, annotation for annotation.
interface Item { id: string; name: string; price: number; qty: number }
interface Order { id: string; customer: string; items: Item[]; shipped: boolean }
interface Summary { orders: number; revenue: number; pending: string[] }

const lineTotal = (item: Item): number => item.price * item.qty;

const orderTotal = (order: Order): number => {
  let total: number = 0;
  for (const item of order.items) total += lineTotal(item);
  return total;
};

const summarise = (orders: Order[]): Summary => {
  let revenue: number = 0;
  const pending: string[] = [];
  for (const order of orders) {
    revenue += orderTotal(order);
    if (!order.shipped) pending.push(order.customer);
  }
  return { orders: orders.length, revenue, pending };
};

const makeOrder = (id: string, customer: string, prices: number[]): Order => {
  const items: Item[] = [];
  prices.forEach((price, i) => {
    items.push({ id: `${id}-${i}`, name: `item ${i}`, price, qty: i + 1 });
  });
  return { id, customer, items, shipped: false };
};

class Ledger {
  constructor(public orders: Order[] = []) {}
  add(order: Order): Ledger { this.orders.push(order); return this; }
  ship(id: string): boolean {
    for (const order of this.orders) if (order.id === id) { order.shipped = true; return true; }
    return false;
  }
  summary(): Summary { return summarise(this.orders); }
}

const ledger = new Ledger();
ledger.add(makeOrder('a', 'Ada', [9.5, 3.25]));
ledger.add(makeOrder('b', 'Bo', [12]));
ledger.ship('a');
const report: Summary = ledger.summary();
console.log(report);
