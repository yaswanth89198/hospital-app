import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FlaskConical,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import {
  calculateHospitalBillTotals,
  csvEscape,
  downloadTextFile,
  formatMinorMoney,
  parseMoneyToMinor,
} from '../../services/journeyCalculations';
import {
  createDemoHospitalBill,
  filterByProfile,
  makeId,
  makeMeta,
} from '../../services/patientJourneyStore';
import type {
  BillLineCategory,
  BillLineItem,
  HospitalBillRecord,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';

interface HospitalBillDecoderPanelProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
}

const CATEGORIES: BillLineCategory[] = [
  'consultation',
  'diagnostics',
  'pharmacy',
  'room',
  'procedure',
  'nursing',
  'consumables',
  'other',
];

export const HospitalBillDecoderPanel: React.FC<HospitalBillDecoderPanelProps> = ({
  db,
  activeProfileId,
  onMutate,
}) => {
  const bills = filterByProfile(db.bills, activeProfileId);
  const [selectedBillId, setSelectedBillId] = useState<string>('');
  const [newHospital, setNewHospital] = useState('');
  const [newBillNo, setNewBillNo] = useState('');
  const [newStatedTotal, setNewStatedTotal] = useState('');

  // Line item form
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<BillLineCategory>('consultation');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');
  const [itemDate, setItemDate] = useState('');

  const activeBill: HospitalBillRecord | null =
    bills.find((b) => b.id === selectedBillId) || bills[0] || null;

  const calc = useMemo(() => {
    if (!activeBill) return null;
    return calculateHospitalBillTotals(
      activeBill.items,
      activeBill.statedTotalMinor,
      activeBill.currency
    );
  }, [activeBill]);

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHospital.trim()) return;
    const bill: HospitalBillRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('bill'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      hospitalName: newHospital.trim(),
      billNumber: newBillNo.trim(),
      billDate: new Date().toISOString().slice(0, 10),
      currency: 'INR',
      statedTotalMinor: newStatedTotal.trim() ? parseMoneyToMinor(newStatedTotal) : undefined,
      paidMinor: 0,
      notes: '',
      items: [],
    };
    await onMutate((prev) => ({ ...prev, bills: [bill, ...prev.bills] }));
    setSelectedBillId(bill.id);
    setNewHospital('');
    setNewBillNo('');
    setNewStatedTotal('');
  };

  const handleLoadDemoBill = async () => {
    const demo = createDemoHospitalBill('local_user', activeProfileId);
    await onMutate((prev) => ({ ...prev, bills: [demo, ...prev.bills] }));
    setSelectedBillId(demo.id);
  };

  const handleAddLineItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBill || !desc.trim() || !unitPrice.trim()) return;
    const item: BillLineItem = {
      id: makeId('bitem'),
      description: desc.trim(),
      category: cat,
      quantity: Math.max(1, Number(qty) || 1),
      unitPriceMinor: parseMoneyToMinor(unitPrice),
      discountMinor: parseMoneyToMinor(discount),
      taxMinor: parseMoneyToMinor(tax),
      date: itemDate || undefined,
    };
    await onMutate((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === activeBill.id
          ? { ...b, items: [...b.items, item], updatedAt: new Date().toISOString() }
          : b
      ),
    }));
    setDesc('');
    setQty('1');
    setUnitPrice('');
    setDiscount('0');
    setTax('0');
    setItemDate('');
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!activeBill) return;
    await onMutate((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === activeBill.id
          ? { ...b, items: b.items.filter((i) => i.id !== itemId), updatedAt: new Date().toISOString() }
          : b
      ),
    }));
  };

  const handleExportCsv = () => {
    if (!activeBill || !calc) return;
    const header = ['Description', 'Category', 'Quantity', 'Unit Price', 'Discount', 'Tax', 'Date'].join(',');
    const rows = activeBill.items.map((i) =>
      [
        csvEscape(i.description),
        csvEscape(i.category),
        csvEscape(i.quantity),
        csvEscape((i.unitPriceMinor / 100).toFixed(2)),
        csvEscape((i.discountMinor / 100).toFixed(2)),
        csvEscape((i.taxMinor / 100).toFixed(2)),
        csvEscape(i.date || ''),
      ].join(',')
    );
    rows.push(`TOTAL,,,,,,${(calc.calculatedTotalMinor / 100).toFixed(2)}`);
    downloadTextFile(`${activeBill.billNumber || 'hospital-bill'}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
  };

  const handleDeleteBill = async (id: string) => {
    await onMutate((prev) => ({ ...prev, bills: prev.bills.filter((b) => b.id !== id) }));
    if (selectedBillId === id) setSelectedBillId('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Hospital Bill Decoder</h3>
          <p className="text-xs text-[#4C6771]">
            Exact integer paise/cents arithmetic to verify totals, spot possible duplicate lines, and prepare neutral billing-desk questions. Never accuses a hospital of fraud or estimates hidden costs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLoadDemoBill()}
          className="min-h-[38px] px-3 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Load demo bill (INR 2,000)</span>
        </button>
      </div>

      {/* Create Bill */}
      <form
        onSubmit={handleCreateBill}
        className="rounded-2xl bg-white border border-[#D2E8EE] p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs"
      >
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Hospital name *</span>
          <input
            type="text"
            required
            value={newHospital}
            onChange={(e) => setNewHospital(e.target.value)}
            placeholder="Printed on bill"
            className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Bill number</span>
          <input
            type="text"
            value={newBillNo}
            onChange={(e) => setNewBillNo(e.target.value)}
            placeholder="Optional"
            className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Printed grand total (INR)</span>
          <input
            type="text"
            inputMode="decimal"
            value={newStatedTotal}
            onChange={(e) => setNewStatedTotal(e.target.value)}
            placeholder="e.g., 2000.00"
            className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
        </label>
        <button
          type="submit"
          className="min-h-[40px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Bill</span>
        </button>
      </form>

      {bills.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {bills.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBillId(b.id)}
              className={`min-h-[34px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                activeBill?.id === b.id
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#152C37] border-[#D2E8EE]'
              }`}
            >
              {b.isDemo ? '[DEMO] ' : ''}
              {b.hospitalName}
            </button>
          ))}
        </div>
      )}

      {!activeBill || !calc ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <Receipt className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No bills added yet</p>
          <p>Create a bill above or load the clearly labeled fictional INR 2,000 demo to verify arithmetic.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#EEF5F8]">
            <div>
              {activeBill.isDemo && (
                <span className="inline-block mb-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-extrabold text-amber-950 uppercase">
                  Fictional Illustrative Demo Data — Not A Real Bill
                </span>
              )}
              <h4 className="text-sm font-extrabold text-[#152C37]">{activeBill.hospitalName}</h4>
              <p className="text-xs text-[#4C6771]">
                {activeBill.billNumber || 'No bill ref'} · {activeBill.billDate}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[34px] px-3 rounded-lg bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteBill(activeBill.id)}
                className="min-h-[34px] px-2.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                aria-label="Delete bill"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-3">
              <div className="text-[10px] font-bold uppercase text-[#5B7580]">Subtotal</div>
              <div className="text-sm font-extrabold text-[#152C37] tabular-nums mt-0.5">
                {formatMinorMoney(calc.grossSubtotalMinor, activeBill.currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-3">
              <div className="text-[10px] font-bold uppercase text-[#5B7580]">Discounts / Tax</div>
              <div className="text-xs font-bold text-[#152C37] tabular-nums mt-0.5">
                -{formatMinorMoney(calc.totalDiscountMinor, activeBill.currency)} / +{formatMinorMoney(calc.totalTaxMinor, activeBill.currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#E3F5F4] border border-[#008B89]/30 p-3">
              <div className="text-[10px] font-bold uppercase text-[#07585E]">Calculated Total</div>
              <div className="text-sm font-extrabold text-[#07585E] tabular-nums mt-0.5">
                {formatMinorMoney(calc.calculatedTotalMinor, activeBill.currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-3">
              <div className="text-[10px] font-bold uppercase text-[#5B7580]">Printed Total</div>
              <div className="text-sm font-extrabold text-[#152C37] tabular-nums mt-0.5">
                {calc.statedTotalMinor !== null
                  ? formatMinorMoney(calc.statedTotalMinor, activeBill.currency)
                  : 'Not entered'}
              </div>
            </div>
          </div>

          {calc.matchesStatedTotal !== null && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-2 ${
                calc.matchesStatedTotal
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              {calc.matchesStatedTotal ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Exact match: itemized lines equal the printed grand total.</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Difference of {formatMinorMoney(Math.abs(calc.differenceMinor || 0), activeBill.currency)} between itemized lines and printed grand total.
                  </span>
                </>
              )}
            </div>
          )}

          {/* Add Line Item */}
          <form onSubmit={handleAddLineItem} className="rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-3 grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
            <input
              type="text"
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Charge description"
              className="col-span-2 min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] px-2.5"
            />
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as BillLineCategory)}
              className="min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] px-2 capitalize"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Qty"
              className="min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] px-2.5"
            />
            <input
              type="text"
              inputMode="decimal"
              required
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder="Unit rate"
              className="min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] px-2.5"
            />
            <button
              type="submit"
              className="min-h-[38px] rounded-lg bg-[#008B89] text-white font-bold cursor-pointer"
            >
              Add Line
            </button>
          </form>

          {/* Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#D2E8EE] text-[#4C6771]">
                  <th className="py-2 pr-2">Description</th>
                  <th className="py-2 pr-2">Category</th>
                  <th className="py-2 pr-2 text-right">Qty</th>
                  <th className="py-2 pr-2 text-right">Unit</th>
                  <th className="py-2 pr-2 text-right">Net</th>
                  <th className="py-2 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF5F8]">
                {activeBill.items.map((item) => {
                  const isDup = calc.duplicateIds.includes(item.id);
                  const net = Math.round(item.quantity * item.unitPriceMinor) - item.discountMinor + item.taxMinor;
                  return (
                    <tr key={item.id} className={isDup ? 'bg-amber-50/70' : ''}>
                      <td className="py-2 pr-2 font-semibold text-[#152C37]">
                        {item.description}
                        {isDup && (
                          <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[9.5px] font-bold">
                            Possible duplicate
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2 capitalize text-[#4C6771]">{item.category}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">
                        {formatMinorMoney(item.unitPriceMinor, activeBill.currency)}
                      </td>
                      <td className="py-2 pr-2 text-right font-bold tabular-nums text-[#07585E]">
                        {formatMinorMoney(net, activeBill.currency)}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void handleRemoveItem(item.id)}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                          aria-label={`Remove ${item.description}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {calc.billingQuestions.length > 0 && (
            <div className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] p-3 space-y-1.5 text-xs">
              <div className="font-extrabold text-[#07585E]">Neutral Questions for the Billing Desk</div>
              <ul className="list-disc pl-4 space-y-1 text-[#152C37]">
                {calc.billingQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
