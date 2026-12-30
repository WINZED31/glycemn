import React, { useState } from 'react';
import {
  BluetoothConnected,
  BluetoothOff,
  BluetoothSearching,
  History,
  RefreshCw,
  X,
} from 'lucide-react';
import { ModalWrapper } from '../components/SharedModals';
import { useGluco } from '../context/GlucoContext';

export const BluetoothDevicesScreen: React.FC = () => {
  const {
    state,
    pairNearbyDevice,
    rescanDevices,
    syncSavedDevice,
    toggleSavedDeviceConnection,
    classifyAutoReading,
    importCgmDevice,
  } = useGluco();
  const [historyOpen, setHistoryOpen] = useState(false);

  const unpairedCount = state.nearbyDevices.filter((d) => !d.paired).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title & History Trigger */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-headline text-xl font-bold text-on-surface">
          الأجهزة والربط الذكي
        </h1>
        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-primary hover:border-primary transition-colors whitespace-nowrap"
        >
          <History className="w-3.5 h-3.5" />
          <span>سجل الأجهزة</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Column: Bluetooth Scan + Saved Devices */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Bluetooth Scan Card */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <BluetoothSearching className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-title text-lg font-bold text-on-surface">
                  البحث عن أجهزة قريبة
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {unpairedCount > 0
                    ? `تم العثور على ${unpairedCount} أجهزة متوافقة للاتصال`
                    : 'تم ربط جميع الأجهزة المكتشفة قريباً'}
                </p>
              </div>
            </header>

            <div className="flex flex-col gap-2">
              {state.nearbyDevices.map((device, idx) => (
                <div
                  key={device.id}
                  className="bg-surface-container-low rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{device.name}</p>
                    <p className="text-xs text-on-surface-variant truncate">{device.signal}</p>
                  </div>
                  <button
                    type="button"
                    disabled={device.paired}
                    onClick={() => pairNearbyDevice(device.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      device.paired
                        ? 'bg-success-container text-on-success-container'
                        : idx === 0
                          ? 'bg-primary text-on-primary hover:bg-primary-vivid'
                          : 'bg-primary-container text-on-primary-container hover:bg-secondary-container'
                    }`}
                  >
                    {device.paired ? 'تم الربط والحفظ' : 'ربط الجهاز'}
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={rescanDevices}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:border-primary transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-primary" />
              <span>إعادة البحث عن أجهزة Bluetooth</span>
            </button>
          </article>

          {/* Saved & Connected Devices */}
          <section className="flex flex-col gap-3" aria-labelledby="saved-devices-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="saved-devices-heading" className="font-headline text-lg font-bold text-on-surface">
                الأجهزة المحفوظة في الحساب
              </h2>
              <span className="text-xs text-on-surface-variant">يدعم تعدد الأجهزة</span>
            </div>

            {state.savedDevices.map((dev) => (
              <article
                key={dev.id}
                className={`bg-surface-container-lowest rounded-2xl border p-4 flex flex-col gap-3 ${
                  dev.connected ? 'border-outline-variant' : 'border-error'
                }`}
              >
                <header className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-on-surface truncate">{dev.name}</h3>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        dev.connected ? 'text-on-surface-variant' : 'text-error'
                      }`}
                    >
                      {dev.lastSync}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      dev.connected
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {dev.connected ? (
                      <BluetoothConnected className="w-3.5 h-3.5" />
                    ) : (
                      <BluetoothOff className="w-3.5 h-3.5" />
                    )}
                    <span>{dev.connected ? 'متصل' : 'غير متصل'}</span>
                  </span>
                </header>

                {dev.connected ? (
                  <div className="flex items-center gap-2 pt-2.5 border-t border-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => syncSavedDevice(dev.id)}
                      className="flex-1 min-h-[38px] py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors"
                    >
                      مزامنة القراءات
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSavedDeviceConnection(dev.id)}
                      className="min-h-[38px] px-4 py-2 rounded-lg bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors"
                    >
                      فصل الجهاز
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSavedDeviceConnection(dev.id)}
                    className="w-full min-h-[38px] py-2 rounded-lg bg-error text-on-error text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    إعادة ربط الجهاز
                  </button>
                )}
              </article>
            ))}
          </section>
        </div>

        {/* Left Column: Auto-Received Readings + CGM */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Auto-Received Readings */}
          <section className="flex flex-col gap-3" aria-labelledby="auto-readings-heading">
            <h2 id="auto-readings-heading" className="font-headline text-lg font-bold text-on-surface">
              قراءات مستقبلة تلقائياً
            </h2>

            {state.autoReadings.map((reading) => {
              const needsClassification = !reading.classification;
              return (
                <div
                  key={reading.id}
                  className={`bg-surface-container-lowest rounded-2xl border p-4 flex flex-col gap-3 ${
                    needsClassification ? 'border-warning' : 'border-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`min-w-[58px] text-center px-3 py-1.5 rounded-xl font-mono text-lg font-bold tabular-nums shrink-0 ${
                          needsClassification
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-success-container text-on-success-container'
                        }`}
                        dir="ltr"
                      >
                        {reading.value}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {needsClassification
                            ? 'حدد تصنيف القراءة'
                            : `تصنيف: ${reading.classification}`}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">
                          {reading.time} •{' '}
                          {needsClassification
                            ? 'لم يرسل الجهاز التصنيف'
                            : reading.deviceName}
                        </p>
                      </div>
                    </div>

                    {!needsClassification && (
                      <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold shrink-0 whitespace-nowrap">
                        مزامنة آلية
                      </span>
                    )}
                  </div>

                  {needsClassification && (
                    <div className="flex flex-wrap gap-2">
                      {['صائم', 'قبل الأكل', 'بعد الأكل'].map((label) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => classifyAutoReading(reading.id, label)}
                          className="px-3.5 py-1.5 rounded-full bg-surface-container-low text-on-surface border border-outline-variant text-xs font-semibold hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* CGM Continuous Monitoring Integrations */}
          <section className="flex flex-col gap-3" aria-labelledby="cgm-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="cgm-heading" className="font-headline text-lg font-bold text-on-surface">
                أجهزة المراقبة المستمرة (CGM)
              </h2>
              <span className="text-xs font-semibold text-primary">استيراد رسمي</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {state.cgmDevices.map((cgm) => (
                <div
                  key={cgm.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">{cgm.name}</p>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      {cgm.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => importCgmDevice(cgm.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      cgm.connected
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-primary-container text-on-primary-container hover:bg-secondary-container'
                    }`}
                  >
                    {cgm.connected ? 'تم الربط' : 'استيراد'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Linked Devices History Modal */}
      <ModalWrapper open={historyOpen} onClose={() => setHistoryOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            سجل الأجهزة المرتبطة
          </h2>
          <button
            type="button"
            onClick={() => setHistoryOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {state.savedDevices.map((dev) => (
            <div key={dev.id} className="p-3.5 rounded-xl bg-surface-container-low">
              <p className="text-sm font-bold text-on-surface">{dev.name}</p>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                مرتبط منذ {dev.linkedSince} • {dev.importedCount} قراءة مستوردة
              </p>
            </div>
          ))}
          {state.cgmDevices
            .filter((c) => c.connected)
            .map((cgm) => (
              <div key={cgm.id} className="p-3.5 rounded-xl bg-surface-container-low">
                <p className="text-sm font-bold text-on-surface">{cgm.name} (CGM)</p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  آخر استيراد رسمي: {cgm.lastImport || 'اليوم'}
                </p>
              </div>
            ))}
        </div>
      </ModalWrapper>
    </div>
  );
};
