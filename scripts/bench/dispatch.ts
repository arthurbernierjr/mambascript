// Fulfilment service. Allocate an order in priority order, reject incomplete
// baskets atomically and issue a restocking report in integer cents.
interface Stock {
  sku: string;
  price: number;
  available: number;
  minimum: number;
}

interface Demand {
  sku: string;
  units: number;
}

interface Basket {
  customer: string;
  express: boolean;
  lines: Demand[];
}

interface Invoice {
  customer: string;
  subtotal: number;
  discount: number;
  freight: number;
  tax: number;
  total: number;
}

interface Settlement {
  invoices: Invoice[];
  rejected: string[];
  reorder: Demand[];
  revenue: number;
  remaining: Stock[];
}

// Function · copyStock
// Isolate each reservation attempt. A failed second line leaves inventory intact.
// Example    copyStock stock creates independent counters for all SKUs.
const copyStock = (stock: Stock[]): Stock[] => {
  let snapshot: Stock[] = [];
  for (const item of stock) {
    snapshot.push({sku: item.sku, price: item.price, available: item.available, minimum: item.minimum});
  }
  return snapshot;
};

// Function · reserve
// Deduct a single line from the trial stock and return its extended price.
// Example    Two units priced at 400 yield 800. Missing stock yields -1.
const reserve = (stock: Stock[], line: Demand): number => {
  if (line.units < 1) {
    return -1;
  }
  for (const item of stock) {
    if (item.sku === line.sku && item.available >= line.units) {
      item.available -= line.units;
      return item.price * line.units;
    }
  }
  return -1;
};

// Function · quote
// Compute an all-or-nothing subtotal, including repeated SKUs in the basket.
// Example    A repeated line exceeding the remaining stock rejects the basket.
const quote = (stock: Stock[], basket: Basket): number => {
  let subtotal: number = 0;
  for (const line of basket.lines) {
    let amount: number = reserve(stock, line);
    if (amount < 0) {
      return -1;
    }
    subtotal += amount;
  }
  return subtotal;
};

// Function · invoiceFor
// Apply a bulk discount, select freight and round tax once after discount.
// Example    Standard freight is waived at 5000 cents.
const invoiceFor = (basket: Basket, subtotal: number): Invoice => {
  let discount: number = 0;
  if (subtotal >= 10000) {
    discount = Math.floor(subtotal / 10);
  }
  let freight: number = 0;
  if (basket.express) {
    freight = 1200;
  } else if (subtotal < 5000) {
    freight = 500;
  }
  let tax: number = Math.round((subtotal - discount) * 0.08);
  let total: number = subtotal - discount + freight + tax;
  return {customer: basket.customer, subtotal, discount, freight, tax, total};
};

// Function · planPurchases
// Produce one order per shortage without requesting zero units.
// Example    A minimum of 8 and a balance of 5 require 3 units.
const planPurchases = (stock: Stock[]): Demand[] => {
  let purchases: Demand[] = [];
  for (const item of stock) {
    if (item.available < item.minimum) {
      purchases.push({sku: item.sku, units: item.minimum - item.available});
    }
  }
  return purchases;
};

// Function · settle
// Give express baskets first access to the same inventory and commit
// successful reservations before calculating the next customer's quote.
// Example    settle inventory, baskets returns paid invoices and shortages.
const settle = (inventory: Stock[], baskets: Basket[]): Settlement => {
  let remaining: Stock[] = copyStock(inventory);
  let invoices: Invoice[] = [];
  let rejected: string[] = [];
  let revenue: number = 0;
  for (const priority of [true, false]) {
    for (const basket of baskets) {
      if (basket.express === priority) {
        let trial: Stock[] = copyStock(remaining);
        let subtotal: number = quote(trial, basket);
        if (subtotal > 0) {
          let bill: Invoice = invoiceFor(basket, subtotal);
          invoices.push(bill);
          revenue += bill.total;
          remaining = trial;
        } else {
          rejected.push(basket.customer);
        }
      }
    }
  }
  let reorder: Demand[] = planPurchases(remaining);
  return {invoices, rejected, reorder, revenue, remaining};
};
const inventory: Stock[] = [{sku: 'tea', price: 250, available: 10, minimum: 6}, {sku: 'pot', price: 5500, available: 3, minimum: 2}];
const baskets: Basket[] = [
  {customer: 'A', express: false, lines: [{sku: 'tea', units: 2}, {sku: 'tea', units: 7}]},
  {customer: 'B', express: true, lines: [{sku: 'tea', units: 3}, {sku: 'pot', units: 2}]},
  {customer: 'C', express: false, lines: [{sku: 'tea', units: 4}]},
  {customer: 'D', express: false, lines: [{sku: 'pot', units: 0}]},
  {customer: 'E', express: true, lines: [{sku: 'mug', units: 1}]},
  {customer: 'F', express: false, lines: []},
];
const report: Settlement = settle(inventory, baskets);
declare function present(value: unknown): void;
present(report);
