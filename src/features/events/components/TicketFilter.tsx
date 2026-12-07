import { ThemedSelect } from "../../../components/controls/ThemedSelect";
import type { useTicketFilter } from "../data/useTicketFilter";

export function TicketFilter({
  filter,
  onChange,
}: {
  filter: ReturnType<typeof useTicketFilter>;
  onChange: (value: string) => void;
}) {
  return (
    <ThemedSelect
      label="Ticket type"
      value={filter.value}
      onChange={onChange}
      onOpen={filter.open}
      options={[{ value: "", label: "All tickets" }, ...filter.options]}
    >
      {(filter.failed || filter.incomplete) && (
        <small role="status">Some ticket types could not be loaded.</small>
      )}
    </ThemedSelect>
  );
}
