import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { Quote, Vehicle, Zone } from '../api/types';
import { useAuth } from '../auth/useAuth';

// "14:30" od minuta u danu
const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

// Glavni ekran: izaberi vozilo, zonu i trajanje → vidi cenu → plati
export function ParkPage() {
  const { token } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [durationMin, setDurationMin] = useState(0);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    api<Vehicle[]>('/vehicles', { token }).then(setVehicles);
    api<Zone[]>('/zones').then(setZones);
  }, [token]);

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

  if (vehicles.length === 0) {
    return (
      <p>
        Prvo <Link to="/vehicles">dodaj vozilo</Link>.
      </p>
    );
  }

  return (
    <div className="box">
      <h2>Parkiraj</h2>

      <label>
        Vozilo
        <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
          <option value="">— izaberi —</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plate} {v.label && `(${v.label})`}
            </option>
          ))}
        </select>
      </label>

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

      <button disabled={!vehicleId || !quote || paying} onClick={pay}>
        {paying ? 'Preusmeravam na plaćanje…' : 'Plati'}
      </button>
    </div>
  );
}