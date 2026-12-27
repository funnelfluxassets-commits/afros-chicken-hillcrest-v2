import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  ShieldCheck,
  User,
  Phone,
  CreditCard,
  ArrowLeft,
  Download,
  Lock,
  KeyRound,
  AlertCircle,
  Check,
} from 'lucide-react';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import {
  getRegisteredDrivers,
  getActiveDriverSession,
  registerDriverOnboarding,
  verifyOnboardingPin,
  downloadCompletedAgreementPdf,
  syncDriversFromCloud,
  DriverVehicleType,
} from '../services/driverService';
import { DriverProfile } from '../types';

interface DriverAgreementOnboardingViewProps {
  onBackToMenu: () => void;
  onLaunchDriverPortal: () => void;
}

export const DriverAgreementOnboardingView: React.FC<DriverAgreementOnboardingViewProps> = ({
  onBackToMenu,
  onLaunchDriverPortal,
}) => {
  const isAdminAccess =
    typeof window !== 'undefined' &&
    (sessionStorage.getItem('afros_driver_admin_mode') === 'true' ||
      sessionStorage.getItem('afros_staff_role') === 'admin' ||
      localStorage.getItem('afros_staff_role') === 'admin');

  const isDriverLoggedIn =
    typeof window !== 'undefined' &&
    (sessionStorage.getItem('afros_staff_role') === 'driver' ||
      localStorage.getItem('afros_staff_role') === 'driver');

  const [isPinAuthenticated, setIsPinAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlPin = params.get('pin') || params.get('code');
      if (urlPin && verifyOnboardingPin(urlPin)) {
        sessionStorage.setItem('afros_onboarding_unlocked', 'true');
        return true;
      }
      return (
        sessionStorage.getItem('afros_onboarding_unlocked') === 'true' ||
        isAdminAccess ||
        isDriverLoggedIn
      );
    }
    return false;
  });

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [drivers, setDrivers] = useState<DriverProfile[]>(() => getRegisteredDrivers());
  const [selectedDriverSlot, setSelectedDriverSlot] = useState<number>(() => {
    if (isDriverLoggedIn && !isAdminAccess) {
      return getActiveDriverSession().driverNumber || 1;
    }
    return 1;
  });

  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('Hillcrest / Greater Durban');
  const [vehicleType, setVehicleType] = useState<DriverVehicleType>('motorcycle');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [licenceCode, setLicenceCode] = useState('Code A / A1 (Motorcycle)');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [branchCode, setBranchCode] = useState('470010');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [digitalSignature, setDigitalSignature] = useState('');
  const [savedDriver, setSavedDriver] = useState<DriverProfile | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    syncDriversFromCloud().then((synced) => {
      setDrivers(synced);
    });
  }, []);

  // Pre-fill form when selecting Magwaza (1), Sizwe (2), or Londi (3)
  useEffect(() => {
    const existing = drivers.find((d) => d.driverNumber === selectedDriverSlot);
    if (existing) {
      setName(existing.name || '');
      setPhone(existing.phone === 'Pending Tomorrow' ? '' : existing.phone || '');
      setIdNumber(existing.idOrPassportNumber === 'Pending Tomorrow' ? '' : existing.idOrPassportNumber || '');
      setResidentialAddress(existing.residentialAddress || 'Hillcrest / Greater Durban');
      setVehicleType(existing.vehicleType || 'motorcycle');
      setVehicleDetails(existing.vehicleDetails === 'Pending Tomorrow' ? '' : existing.vehicleDetails || '');
      setVehicleReg(existing.vehicleReg === 'Pending' ? '' : existing.vehicleReg || '');
      setLicenceCode(existing.licenceCode || 'Code A / A1 (Motorcycle)');
      setBankName(existing.bankName === 'Pending Tomorrow' ? '' : existing.bankName || '');
      setAccountNumber(existing.accountNumber === 'Pending Tomorrow' ? '' : existing.accountNumber || '');
      setAccountHolder(existing.accountHolder || existing.name || '');
      setBranchCode(existing.branchCode || '470010');
      setDigitalSignature(existing.onboardingCompleted ? existing.name : '');
    } else {
      setName('');
      setPhone('');
      setIdNumber('');
      setVehicleDetails('');
      setVehicleReg('');
      setBankName('');
      setAccountNumber('');
      setAccountHolder('');
      setDigitalSignature('');
    }
  }, [selectedDriverSlot, drivers]);

  useEffect(() => {
    setSavedDriver(null);
    setFormError(null);
  }, [selectedDriverSlot]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyOnboardingPin(pinInput)) {
      sessionStorage.setItem('afros_onboarding_unlocked', 'true');
      setIsPinAuthenticated(true);
      setPinError(null);
    } else {
      setPinError('Invalid onboarding PIN. Use 2026 or Admin PIN.');
      setPinInput('');
    }
  };

  const handleSaveAgreement = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !phone.trim()) {
      setFormError('Please enter the driver’s full name and phone number.');
      return;
    }
    if (!agreedTerms || !digitalSignature.trim()) {
      setFormError('Please confirm the agreement terms and type the driver’s full name as digital signature.');
      return;
    }

    const existing = drivers.find((d) => d.driverNumber === selectedDriverSlot);
    const saved = registerDriverOnboarding({
      preferredDriverNumber: selectedDriverSlot,
      name: name.trim(),
      phone: phone.trim(),
      pin: existing?.pin || `100${selectedDriverSlot}`,
      idOrPassportNumber: idNumber.trim() || 'Pending Verification',
      residentialAddress: residentialAddress.trim() || 'Hillcrest / Greater Durban',
      vehicleType,
      vehicleDetails: vehicleDetails.trim() || 'Delivery Motorbike',
      vehicleReg: vehicleReg.trim().toUpperCase() || 'Pending Reg',
      licenceCode,
      bankName: bankName.trim() || 'Pending',
      accountNumber: accountNumber.trim() || 'Pending',
      accountHolder: accountHolder.trim() || name.trim(),
      branchCode: branchCode.trim() || '470010',
    });

    setDrivers(getRegisteredDrivers());
    setSavedDriver(saved);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!isPinAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0c0d12] text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-zinc-900 border border-[#FFD100]/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFD100] text-black flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white uppercase">Afro’s Driver Onboarding</h1>
              <p className="text-xs text-zinc-400">Enter Manager / Onboarding PIN (2026)</p>
            </div>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN (e.g. 2026)"
                className="w-full px-4 py-3 rounded-xl bg-black border border-white/15 text-white text-center text-lg font-mono tracking-widest focus:outline-none focus:border-[#FFD100]"
                autoFocus
              />
            </div>

            {pinError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FFD100] hover:bg-[#e6bc00] text-black font-black text-sm uppercase tracking-wide cursor-pointer transition-colors"
            >
              Unlock Driver Agreement
            </button>

            <button
              type="button"
              onClick={onBackToMenu}
              className="w-full py-2 text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
            >
              ← Back to Menu
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0d12] text-zinc-100 pb-16">
      <header className="sticky top-0 z-30 bg-[#13141b] border-b border-white/10 px-4 sm:px-6 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="text-center">
            <h1 className="text-sm sm:text-base font-black text-[#FFD100] uppercase tracking-wide">
              Afro’s Chicken Hillcrest • Driver Agreement
            </h1>
            <p className="text-[11px] text-zinc-400">Shop 5, The Junction, 5 Inanda Rd, Hillcrest</p>
          </div>

          <button
            type="button"
            onClick={onLaunchDriverPortal}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white cursor-pointer"
          >
            Driver App ➔
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Driver Selector Tabs (visible to Admin / Onboarding PIN only; locked for individual drivers) */}
        {(isAdminAccess || !isDriverLoggedIn) && (
          <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="text-xs font-black uppercase text-zinc-400 tracking-wider">
              Select Driver Profile to Complete / Update
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[1, 2, 3].map((slot) => {
                const drv = drivers.find((d) => d.driverNumber === slot);
                const isSelected = selectedDriverSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedDriverSlot(slot)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFD100] text-black border-[#FFD100] shadow-lg'
                        : 'bg-zinc-950 text-zinc-200 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase">Driver #{slot}</span>
                      {drv?.onboardingCompleted && (
                        <CheckCircle2 className={`w-3.5 h-3.5 ${isSelected ? 'text-black' : 'text-emerald-400'}`} />
                      )}
                    </div>
                    <div className="text-sm font-black truncate mt-0.5">{drv?.name || `Driver ${slot}`}</div>
                    <div className={`text-[10px] font-mono ${isSelected ? 'text-black/80' : 'text-zinc-400'}`}>
                      Starting PIN: {drv?.pin || `100${slot}`}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedDriverSlot(drivers.length + 1)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedDriverSlot > 3
                    ? 'bg-[#FFD100] text-black border-[#FFD100]'
                    : 'bg-zinc-950 text-zinc-300 border-dashed border-white/20 hover:border-white/40'
                }`}
              >
                <div className="text-[10px] font-black uppercase">+ New Slot</div>
                <div className="text-sm font-black mt-0.5">Add Driver</div>
              </button>
            </div>
          </div>
        )}

        {/* Success Confirmation Card */}
        {savedDriver && (
          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-black text-white">
                  Agreement Saved & Signed for {savedDriver.name}!
                </h2>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Driver #{savedDriver.driverNumber} is now active. Login PIN: <strong className="font-mono">{savedDriver.pin}</strong> (they can change their PIN anytime inside the Driver App).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => downloadCompletedAgreementPdf(savedDriver)}
                className="px-4 py-2.5 rounded-xl bg-[#FFD100] hover:bg-[#e6bc00] text-black text-xs font-black flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>Download Signed Agreement (PDF)</span>
              </button>

              <button
                type="button"
                onClick={onLaunchDriverPortal}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 cursor-pointer"
              >
                <DeliveryMotorbikeIcon className="w-4 h-4" />
                <span>Open Driver Portal ➔</span>
              </button>
            </div>
          </div>
        )}

        {/* Onboarding Form */}
        <form onSubmit={handleSaveAgreement} className="bg-zinc-900/80 border border-white/10 rounded-3xl p-5 sm:p-7 space-y-6">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <FileText className="w-5 h-5 text-[#FFD100]" />
            <h2 className="text-base font-black text-white uppercase">
              Independent Driver Service &amp; Indemnity Agreement
            </h2>
          </div>

          {/* 1. Personal Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-[#FFD100] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>1. Driver Personal Details</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Magwaza"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">WhatsApp / Cell Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 078 123 4567"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">SA ID / Passport Number</label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="13-digit ID or Passport"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Residential Area / Address</label>
                <input
                  type="text"
                  value={residentialAddress}
                  onChange={(e) => setResidentialAddress(e.target.value)}
                  placeholder="Hillcrest / Greater Durban"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
            </div>
          </div>

          {/* 2. Bike / Vehicle Details */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <h3 className="text-xs font-black uppercase text-[#FFD100] flex items-center gap-1.5">
              <DeliveryMotorbikeIcon className="w-4 h-4" />
              <span>2. Motorbike / Vehicle Details</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as DriverVehicleType)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                >
                  <option value="motorcycle">Motorcycle / Scooter</option>
                  <option value="light_vehicle">Light Vehicle / Car</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Bike Make, Model &amp; Colour</label>
                <input
                  type="text"
                  value={vehicleDetails}
                  onChange={(e) => setVehicleDetails(e.target.value)}
                  placeholder="e.g. Big Boy 150CC Black"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Number Plate / Registration</label>
                <input
                  type="text"
                  value={vehicleReg}
                  onChange={(e) => setVehicleReg(e.target.value)}
                  placeholder="e.g. ND 123 456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white uppercase focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Driver Licence Code</label>
                <select
                  value={licenceCode}
                  onChange={(e) => setLicenceCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                >
                  <option value="Code A / A1 (Motorcycle)">Code A / A1 (Motorcycle)</option>
                  <option value="Code 8 / Code B (Light Vehicle)">Code 8 / Code B (Light Vehicle)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 3. Banking Details */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <h3 className="text-xs font-black uppercase text-[#FFD100] flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              <span>3. Payout Banking Details (80% Fee + 100% Tips)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Bank Name</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Capitec / FNB / TymeBank"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Account Number</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account number"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Account Holder Name</label>
                <input
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="Account holder"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Branch Code</label>
                <input
                  type="text"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="e.g. 470010"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-white focus:outline-none focus:border-[#FFD100]"
                />
              </div>
            </div>
          </div>

          {/* 4. Full-Length Agreement Terms & Signature */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <h3 className="text-xs font-black uppercase text-[#FFD100] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>4. Full Independent Contractor Agreement &amp; Digital Signature</span>
            </h3>
            <div className="p-4 sm:p-5 rounded-2xl bg-black/70 border border-white/15 text-xs text-zinc-300 space-y-3 leading-relaxed max-h-96 overflow-y-auto">
              <div>
                <h4 className="font-black text-white uppercase">2. Status as Independent Contractor</h4>
                <p className="mt-1">2.1. The Driver is engaged strictly as an Independent Contractor and not as an employee, agent, or representative of Afro’s Chicken Shop (Hillcrest).</p>
                <p>2.2. There is no entitlement to basic employment benefits (sick leave, annual leave, overtime, UIF, or severance). The Driver operates autonomously and is solely responsible for declaring income tax to SARS.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">3. Vehicle, Fuel, Phone &amp; Equipment Requirements</h4>
                <p className="mt-1">3.1. The Driver provides their own motorcycle, scooter, or light vehicle at their own expense. Fuel, tyres, servicing, and roadworthiness are the Driver’s sole responsibility.</p>
                <p>3.2. The Driver must possess a working smartphone with active cellular data capable of running WhatsApp and navigation apps (Google Maps / Waze).</p>
                <p>3.3. Food orders must always be transported in a clean, insulated thermal delivery bag/box to preserve temperature and hygiene.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">4. Remuneration: Hillcrest Zone-Based Delivery Rates (80% Commission) &amp; Tips</h4>
                <div className="mt-1.5 overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-zinc-900 text-[#FFD100] uppercase">
                      <tr>
                        <th className="p-2">Zone &amp; Radius</th>
                        <th className="p-2">Zone Fee</th>
                        <th className="p-2">Driver (80%)</th>
                        <th className="p-2">Key Suburbs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      <tr><td className="p-2 font-bold text-white">Zone 1 (0–3 km)</td><td className="p-2">R39.00</td><td className="p-2 text-emerald-400 font-bold">R30.00</td><td className="p-2">Hillcrest CBD, Hilldene, Plantations, St Helier, Emberton</td></tr>
                      <tr><td className="p-2 font-bold text-white">Zone 2 (3–6 km)</td><td className="p-2">R45.00</td><td className="p-2 text-emerald-400 font-bold">R36.00</td><td className="p-2">Kearsney, Gillitts, Winston Park, Everton, Botha’s Hill (Lower)</td></tr>
                      <tr><td className="p-2 font-bold text-white">Zone 3 (6–9 km)</td><td className="p-2">R65.00</td><td className="p-2 text-emerald-400 font-bold">R52.00</td><td className="p-2">Waterfall, Shongweni, Kloof, Forest Hills, Crestholme, Summerveld</td></tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-1.5">4.2. The Driver retains 100% of all customer tips without any platform deduction.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">5. Payment Schedule &amp; Bank Settlement Cycle</h4>
                <p className="mt-1">5.1. Weekly billing runs Monday 00:00 to Saturday 23:59. Management reconciles trips every Monday morning and transfers EFT payouts into the Driver’s linked bank account every Monday by 12:00 PM alongside a WhatsApp trip statement.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">6. Cash-on-Delivery (COD) Collection &amp; Remittance</h4>
                <p className="mt-1">6.1. For COD orders, the Driver must collect full payment before releasing the food package and remit 100% of store cash immediately upon return to the store. Failure to remit constitutes grounds for immediate termination and civil recovery.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">7. Standards of Hygiene, Conduct &amp; Safety</h4>
                <p className="mt-1">7.1. Bags must remain upright and sealed. Drivers must maintain clean dress and courteous conduct. Zero tolerance for alcohol, narcotics, reckless driving, tampering, or harassment.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">8. Licencing, Insurance &amp; Indemnification</h4>
                <p className="mt-1">8.1. Driver warrants holding a valid South African Driver’s Licence (Code A/A1 or Code 8/B) and roadworthy disc. Afro’s Chicken Shop (Hillcrest) does not provide vehicle or personal accident insurance; the Driver operates at their own sole risk and is responsible for all traffic fines and tolls.</p>
              </div>

              <div>
                <h4 className="font-black text-white uppercase">9. Duration &amp; Termination</h4>
                <p className="mt-1">9.1. Ongoing month-to-month basis; terminable on 7 calendar days’ written notice (including via WhatsApp), or immediately in cases of theft, fraud, intoxication, or severe endangerment.</p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-zinc-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 accent-[#FFD100] w-4 h-4 cursor-pointer"
              />
              <span>
                I confirm that the driver has read and agrees to the Afro’s Chicken Shop – Hillcrest Independent Delivery Driver Agreement &amp; Indemnity terms.
              </span>
            </label>

            <div>
              <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                Driver Digital Signature (Type Full Name) *
              </label>
              <input
                type="text"
                required
                value={digitalSignature}
                onChange={(e) => setDigitalSignature(e.target.value)}
                placeholder="Type driver's full name to sign"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-sm text-[#FFD100] font-serif italic focus:outline-none focus:border-[#FFD100]"
              />
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-[#FFD100] hover:bg-[#e6bc00] text-black font-black text-sm uppercase tracking-wider cursor-pointer shadow-lg flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Sign &amp; Save Driver Agreement</span>
          </button>
        </form>
      </main>
    </div>
  );
};
