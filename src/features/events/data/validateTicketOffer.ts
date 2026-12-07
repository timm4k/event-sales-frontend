export const ticketFields = {
  title: { label: "Ticket title", attributes: { type: "text", maxLength: 80 } },
  price: {
    label: "Price",
    attributes: { type: "number", min: 0, step: "0.01" },
  },
  stock: {
    label: "Quantity",
    attributes: { type: "number", min: 1, max: 2_147_483_647, step: 1 },
  },
} as const;

export type TicketField = keyof typeof ticketFields;
export const ticketFieldNames = Object.keys(ticketFields) as TicketField[];

export function validateTicketOffer(input: Record<TicketField, string>) {
  const title = input.title.trim();
  const priceInput = input.price.trim();
  const price = Number(priceInput);
  const stock = Number(input.stock);
  const { maxLength } = ticketFields.title.attributes;
  const { max } = ticketFields.stock.attributes;

  if (!title || title.length > maxLength)
    return {
      field: "title" as const,
      message: "Enter a ticket title of up to " + maxLength + " characters.",
    };
  if (
    !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(priceInput) ||
    !Number.isFinite(price)
  )
    return {
      field: "price" as const,
      message: "Enter a price of zero or more with up to two decimal places.",
    };
  if (!Number.isInteger(stock) || stock < 1 || stock > max)
    return {
      field: "stock" as const,
      message:
        "Enter a whole quantity between 1 and " +
        max.toLocaleString("en-GB") +
        ".",
    };

  return { offer: { title, price, stock } };
}
