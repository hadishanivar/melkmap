import { useEffect, useState } from "react";
import {
  fetchHouses,
  type FetchHousesFilters,
  type House,
} from "@/client/api";
import { useAsync, useLocalStorage } from "react-use";
import { gradientStops, HousesMap, type HousesMapConfig } from "@/client/components/HousesMap";
import { VscInfo, VscSettingsGear } from "react-icons/vsc";
import { HousesFilters } from "@/client/components/HousesFilters";
import { LuBuilding2, LuHand, LuMagnet, LuStepBack } from "react-icons/lu";
import { createDemoHouses } from "@/client/api/demo";


export function Root() {
  const [filters, setFilters] = useLocalStorage<Omit<FetchHousesFilters, 'polygon'>>('filters', {
    size: [30, 120],
    price: [1_000_000, 900_000_000],
    elevator: true,
    parking: true,
  });

  const [mapConfig] = useLocalStorage<HousesMapConfig>('mapConfig', {
    colors: 'unitPrice',
  });

  const [highlightedPolygon, setHighlightedPolygon] = useState<FetchHousesFilters['polygon'] | undefined>();
  const [polygon, setPolygon] = useState<FetchHousesFilters['polygon'] | undefined>();

  const [progress, setProgress] = useState<number>(0);
  const [progressText, setProgressText] = useState('');
  const [houses, setHouses] = useState<House[]>([]);

  // `?demo=1` fills the map with sample listings (handy for previewing the map
  // without hitting Divar). Remove this block if you don't want it.
  const [isDemo, setIsDemo] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("demo")) {
      setHouses(createDemoHouses());
      setIsDemo(true);
    }
  }, []);

  const crawlHouses = useAsync(async () => {
    if (crawlHouses.loading) return [];
    if (!polygon) return [];
    console.log('Start Crawl...');
    return fetchHouses({
      ...filters,
      polygon,
    }, (p, t, c) => {
      console.log(`${t}: ${p}`, c.length);
      setProgress(p);
      setProgressText(t);
      setHouses(c);
    }).then(() => {
      setProgress(0);
      setProgressText('');
    });
  }, [filters, polygon]);

  // t=0 (cheapest, white) sits on the right so it reads first in RTL
  const legendGradient = `linear-gradient(to right, ${gradientStops
    .map((stop) => `rgb(${stop.color.join(", ")}) ${((1 - stop.t) * 100).toFixed(1)}%`)
    .join(", ")})`;

  return (
    <div className="h-svh w-svw relative">
      <div className="flex items-center z-10 absolute bottom-3 left-1/2 -translate-x-1/2 w-lg mx-auto max-w-[calc(100svw-16px)] rounded-2xl border border-base-content/10 bg-base-100/70 backdrop-blur-md shadow-lg p-2 gap-2">
        <button
          onClick={() => {
            setPolygon(polygon ? undefined : highlightedPolygon);
          }}
          disabled={crawlHouses.loading}
          className="shrink btn btn-md btn-block btn-square btn-primary"
        >
          { polygon && progress ? (
            <div className="flex items-center flex-col justify-between grow gap-px h-full p-2 py-1">
              <label htmlFor="progress-bar" className="text-xs block">{progressText ? `${progressText}...` : ''}</label>
              <progress id="progress-bar" value={progress * 100} max="100" className="progress progress-primary w-full h-2" />
            </div>
          ) : polygon ? (
            <>
              <LuStepBack className="size-5" /> بازنشانی
            </>
          ) : (
            <>
              <LuMagnet className="size-5" /> دریافت از دیوار
            </>
          )}
        </button>
        <button
          onClick={()=>document.querySelector<HTMLDialogElement>('#filters-dialog')!.showModal()}
          title="تنظیمات جست‌وجو"
          className="shrink-0 btn btn-md btn-square btn-soft"
        >
          <VscSettingsGear className="size-5" />
        </button>
        <button
          onClick={()=>document.querySelector<HTMLDialogElement>('#about-dialog')!.showModal()}
          title="درباره"
          className="shrink-0 btn btn-md btn-soft btn-square"
        >
          <VscInfo className="size-5" />
        </button>
      </div>

      <dialog id="filters-dialog" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">تنظیمات جست‌وجو</h3>
          <p className="text-xs opacity-70 mb-2">این فیلترها فقط روی درخواستی که به دیوار فرستاده می‌شود اثر می‌گذارند.</p>
          <div className="modal-action">
            <form method="dialog" className="w-full">
              <HousesFilters value={filters!} onChange={setFilters} />
              <div className="divider" />
              <button className="btn btn-block btn-soft">بستن</button>
            </form>
          </div>
        </div>
      </dialog>

      <dialog id="about-dialog" className="modal">
        <div className="modal-box max-w-lg p-0 overflow-hidden rounded-2xl">
          <div className="flex items-center gap-3 p-5 bg-primary/10">
            <div className="grid place-items-center size-12 shrink-0 rounded-2xl bg-primary/15 text-primary">
              <LuBuilding2 className="size-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-xl leading-tight">ملک‌مپ</h3>
              <p className="text-xs opacity-70 mt-1">نقشه قیمت مسکن برای همه شهرهای ایران</p>
            </div>
          </div>

          <div className="p-5">
            <p className="text-sm leading-7 opacity-90">
              ملک‌مپ یک اپلیکیشن مربوط به <span className="font-bold">Aria CRM</span> است که آگهی‌های آپارتمان را از <a href="https://divar.ir" target="_blank" className="link link-success">دیوار.ir</a> می‌خواند و قیمت مسکن را در شهرهای مختلف ایران روی نقشه نمایش می‌دهد. چه در تهران، مشهد، اصفهان یا شهرهای کوچک‌تر جست‌وجو کنی، ملک‌مپ نمای روشن و مبتنی بر داده‌ای از بازار مسکن به تو می‌دهد.
            </p>

            <div className="mt-5">
              <h4 className="font-bold text-sm mb-2">راهنمای رنگ‌ها</h4>
              <div className="h-3 w-full rounded-full ring-1 ring-base-content/15" style={{ background: legendGradient }} />
              <div className="flex justify-between text-[11px] opacity-70 mt-1.5">
                <span>ارزان</span>
                <span>متوسط</span>
                <span>گران</span>
                <span>لوکس</span>
              </div>
              <p className="text-xs leading-6 opacity-70 mt-3">
                رنگ هر نقطه نشان می‌دهد قیمت آن ملک در کجای بازه‌ی همین جست‌وجو قرار دارد. این بازه فقط نسبت به محدوده‌ی انتخاب‌شده است؛ یعنی «گران» در یک محله ممکن است از «ارزان» در محله‌ای دیگر ارزان‌تر باشد.
              </p>
            </div>

            <form method="dialog" className="mt-5">
              <button className="btn btn-block btn-soft">بستن</button>
            </form>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>بستن</button>
        </form>
      </dialog>

      {!houses.length && !crawlHouses.loading && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none flex items-center gap-2 rounded-full border border-base-content/10 bg-base-100/70 backdrop-blur-md px-4 py-2 text-xs shadow-lg whitespace-nowrap max-w-[calc(100svw-16px)]">
          <LuHand className="size-4 opacity-70" />
          محدوده مورد نظرت را وسط نقشه قرار بده و «دریافت از دیوار» را بزن
        </div>
      )}

      {isDemo && (
        <div className="absolute bottom-2 left-2 z-20 badge badge-sm badge-soft" dir="rtl">
          داده‌ی نمونه — حالت پیش‌نمایش
        </div>
      )}

      <HousesMap
        houses={houses ?? []}
        polygon={polygon}
        locked={!!polygon}
        onHighlightChange={setHighlightedPolygon}
        config={mapConfig}
      />
    </div>
  );
}
