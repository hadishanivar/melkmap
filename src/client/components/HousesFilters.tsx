import { useEffect, useState } from "react";
import { type FetchHousesFilters } from "@/client/api";

type Filters = Omit<FetchHousesFilters, 'polygon'>;

const faNumber = new Intl.NumberFormat("fa-IR");

export function HousesFilters({ value: _value, onChange }: { value: Filters, onChange?: (newValue: Filters) => void }) {
  const [value, setValue] = useState<Filters>(_value);

  useEffect(() => {
    onChange?.(value);
  }, [onChange, value]);

  return (
    <div className="flex flex-col justify-between items-stretch gap-6">

      <label className="input w-full">
        <span className="label">حداقل متراژ (متر)</span>
        <input dir="ltr" type="number" min={10} max={value.size?.[1] ?? 400} value={value.size?.[0] ?? 30} onChange={e => setValue(p => ({ ...p, size: [(e.target.valueAsNumber ?? 0), p?.size?.[1] ?? (e.target.valueAsNumber ?? 0) + 10]}))} step={5} />
      </label>

      <label className="input w-full">
        <span className="label">حداکثر متراژ (متر)</span>
        <input dir="ltr" type="number" min={value.size?.[0] ?? 10} max={400} value={value.size?.[1] ?? 120} onChange={e => setValue(p => ({ ...p, size: [p?.size?.[0] ?? (e.target.valueAsNumber ?? 0) - 10, (e.target.valueAsNumber ?? 0)]}))} step={5} />
      </label>

      <label className="input w-full">
        <span className="label">حداقل قیمت هر متر (تومان)</span>
        <input dir="ltr" type="number" min={0} max={value.price?.[1] ?? 999_000_000} value={value.price?.[0] ?? 0} onChange={e => setValue(p => ({ ...p, price: [(e.target.valueAsNumber ?? 0), p?.price?.[1] ?? (e.target.valueAsNumber ?? 0) + 10]}))} step={1_000_000} />
      </label>

      <label className="input w-full">
        <span className="label">حداکثر قیمت هر متر (تومان)</span>
        <input dir="ltr" type="number" min={value.price?.[0] ?? 0} max={999_000_000} value={value.price?.[1] ?? 999_000_000} onChange={e => setValue(p => ({ ...p, price: [p?.price?.[0] ?? (e.target.valueAsNumber ?? 0) - 10, (e.target.valueAsNumber ?? 0)]}))} step={1_000_000} />
      </label>

      { value.price && (
        <p className="-mt-4 text-xs opacity-70">
          بازه قیمت: از {faNumber.format(value.price[0] ?? 0)} تا {faNumber.format(value.price[1] ?? 0)} تومان برای هر متر
        </p>
      ) }

      <div className="flex items-center gap-2 flex-nowrap w-full justify-between">
        <label className="label">
          <input type="checkbox" defaultChecked={value.parking} onChange={e => setValue(p => ({ ...p, parking: e.target.checked || undefined }))} className="toggle" />
          پارکینگ
        </label>
        <label className="label">
          <input type="checkbox" defaultChecked={value.elevator} onChange={e => setValue(p => ({ ...p, elevator: e.target.checked || undefined }))} className="toggle" />
          آسانسور
        </label>
        <label className="label">
          <input type="checkbox" defaultChecked={value.balcony} onChange={e => setValue(p => ({ ...p, balcony: e.target.checked || undefined }))} className="toggle" />
          بالکن
        </label>
      </div>

      <label className="w-full select">
        <span className="label">آگهی‌دهنده</span>
        <select value={value.advertizer ?? ''} onChange={e => setValue(p => ({ ...p, advertizer: (e.target.value || undefined) as never }))}>
          <option value="">همه</option>
          <option value="person">شخصی</option>
          <option value="business">املاکی</option>
        </select>
      </label>
    </div>
  )
}
