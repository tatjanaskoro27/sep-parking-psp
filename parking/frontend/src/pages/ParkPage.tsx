import { useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '../api/client';
import type { Quote, Vehicle, Zone } from '../api/types';
import { useAuth } from '../auth/useAuth';

// Isto pravilo kao u bekendu (create-vehicle.dto.ts)
const PLATE_RE = /^[A-ZČĆŽŠĐ0-9 -]{3,12}$/;

// "ns 123-ab" → "NS123AB", da se ista tablica prepozna
const normalizePlate = (p: string) => p.toUpperCase().replace(/[\s-]/g, '');

// "14:30" od minuta u danu
const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

// Glavni ekran: upiši tablicu, izaberi zonu i trajanje → vidi cenu → plati
export function ParkPage() {
  const { token } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [plateInput, setPlateInput] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [durationMin, setDurationMin] = useState(0);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    api<Vehicle[]>('/vehicles', { token }).then(setVehicles);
    api<Zone[]>('/zones').then(setZones);
  }, [token]);

  const plate = plateInput.trim().toUpperCase();
  const plateValid = PLATE_RE.test(plate);
  const savedVehicle = vehicles.find((v) => normalizePlate(v.plate) === normalizePlate(plate));

  const zone = zones.find((z) => z.id === zoneId);

  // Dozvoljena trajanja po pravilima zone (min, max, korak)
  const durations = useMemo(() => {
    if (!zone) return [];
    const list: number[] = [];
    for (let d = zone.minDurationMin; d <= zone.maxDurationMin; d += zone.durationStepMin) {
      list.push(d);
    }
    return list;
  }, [zone]);

  // Kad se promeni zona ili trajanje → pitaj bekend za cenu
  useEffect(() => {
    if (!zoneId || !durationMin) return;
    let cancelled = false;
    api<Quote>(`/zones/${zoneId}/quote?durationMin=${durationMin}`)
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setError('');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setQuote(null);
          setError(errorMessage(e));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [zoneId, durationMin]);

  async function pay() {
    setPaying(true); // zaključaj dugme → nema duplog klika
    setError('');
    try {
      // Ako tablica nije među sačuvanim vozilima, prvo je sačuvaj
      let vehicleId = savedVehicle?.id;
      if (!vehicleId) {
        const created = await api<Vehicle>('/vehicles', {
          method: 'POST',
          token,
          body: { plate },
        });
        vehicleId = created.id;
        setVehicles((prev) => [...prev, created]);
      }

      const order = await api<{ orderId: string; checkoutUrl: string }>('/orders', {
        method: 'POST',
        token,
        body: {
          vehicleId,
          zoneId,
          durationMin,
          idempotencyKey: crypto.randomUUID(),
        },
      });
      // Zapamti nalog da bismo posle povratka sa plaćanja proverili status
      sessionStorage.setItem('lastOrderId', order.orderId);
      window.location.href = order.checkoutUrl; // idi na PSP
    } catch (e) {
      setError(errorMessage(e));
      setPaying(false);
    }
  }

  return (
    <div className="box">
      <h2>Parkiraj</h2>

      <label>
        Registarska oznaka
        <input
          list="saved-plates"
          value={plateInput}
          onChange={(e) => setPlateInput(e.target.value)}
          placeholder="NS 123-AB"
          autoComplete="off"
        />
      </label>
      <datalist id="saved-plates">
        {vehicles.map((v) => (
          <option key={v.id} value={v.plate}>
            {v.label}
          </option>
        ))}
      </datalist>
      {plate && !plateValid && (
        <p className="error">Oznaka mora imati 3–12 slova, brojeva, razmaka ili crtica</p>
      )}
      {plateValid && (
        <p className="muted">
          {savedVehicle ? 'Sačuvano vozilo' : 'Vozilo će biti sačuvano u tvojoj listi'}
        </p>
      )}

      <label>
        Zona / lokacija
        <select
          value={zoneId}
          onChange={(e) => {
            setZoneId(e.target.value);
            setDurationMin(0);
            setQuote(null);
          }}
        >
          <option value="">— izaberi —</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name} {z.address && `– ${z.address}`}
            </option>
          ))}
        </select>
      </label>

      {zone && (
        <>
          <p className="muted">
            Cenovnik:{' '}
            {zone.priceRules
              .map((r) => `${hhmm(r.startMinute)}–${hhmm(r.endMinute)} ${r.pricePerHour} ${zone.currency}/h`)
              .join(' · ')}
          </p>
          <label>
            Trajanje
            <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))}>
              <option value={0}>— izaberi —</option>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {d >= 60 ? `${Math.floor(d / 60)} h ${d % 60 ? `${d % 60} min` : ''}` : `${d} min`}
                </option>
              ))}
            </select>
          </label>
        </>
      )}

      {quote && (
        <div className="notice">
          <span className="amount">
            {quote.amount} {quote.currency}
          </span>
          <span className="muted">
            Do {new Date(quote.endAt).toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit' })}
            {quote.freeMinutes > 0 && ` · ${quote.freeMinutes} min van naplate (besplatno)`}
          </span>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <button disabled={!plateValid || !quote || paying} onClick={pay}>
        {paying ? 'Preusmeravam na plaćanje…' : 'Plati'}
      </button>
    </div>
  );
}