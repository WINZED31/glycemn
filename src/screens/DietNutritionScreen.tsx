import React, { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Droplets,
  Loader2,
  Plus,
  ShoppingCart,
  Upload,
  X,
} from 'lucide-react';
import { ModalWrapper } from '../components/SharedModals';
import { useGluco } from '../context/GlucoContext';
import type { HungerLevel } from '../types/gluco';

interface MealEstimate {
  title: string;
  ingredients: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  glycemicNote: string;
}

export const DietNutritionScreen: React.FC = () => {
  const { state, addMeal, addWaterCup, toggleShoppingItem, addShoppingItem } = useGluco();
  const [summaryMode, setSummaryMode] = useState<'daily' | 'weekly'>('daily');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [mealOpen, setMealOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);

  // Manual meal form
  const [foodName, setFoodName] = useState('');
  const [foodQty, setFoodQty] = useState('');
  const [foodCalories, setFoodCalories] = useState('420');
  const [foodCarbs, setFoodCarbs] = useState('38');
  const [hunger, setHunger] = useState<HungerLevel>('شبع مريح');
  const [foodNote, setFoodNote] = useState('');

  // Shopping input
  const [newShopItem, setNewShopItem] = useState('');

  // AI Camera meal recognition
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<MealEstimate | null>({
    title: 'سمك مشوي مع برغل',
    ingredients: 'سمك مشوي (180غ) • برغل مطبوخ (100غ) • سلطة خضراء',
    calories: 410,
    carbs: 28,
    protein: 34,
    fat: 14,
    glycemicNote: 'وجبة متوازنة ومنخفضة المؤشر الجلايسيمي — مناسبة لوجبة الغداء.',
  });

  const dailyTotals = useMemo(() => {
    const totals = state.meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        carbs: acc.carbs + m.carbs,
        protein: acc.protein + m.protein,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, carbs: 0, protein: 0, fat: 0 },
    );
    // Add modest baseline for unlisted snacks to mirror Stitch demo visual when untouched
    return totals;
  }, [state.meals]);

  const displayStats =
    summaryMode === 'weekly'
      ? {
          calories: dailyTotals.calories * 7 + 4420,
          targetCal: 12600,
          carbs: dailyTotals.carbs * 7 + 303,
          targetCarbs: 1120,
          protein: dailyTotals.protein * 7 + 219,
          targetProtein: 665,
          fat: dailyTotals.fat * 7 + 18,
          targetFat: 420,
          adherence: 89,
        }
      : {
          calories: dailyTotals.calories,
          targetCal: 1800,
          carbs: dailyTotals.carbs,
          targetCarbs: 160,
          protein: dailyTotals.protein,
          targetProtein: 95,
          fat: dailyTotals.fat,
          targetFat: 60,
          adherence: Math.min(98, Math.max(60, Math.round((1 - Math.abs(dailyTotals.calories - 1420) / 1800) * 92))),
        };

  const handleSaveManualMeal = () => {
    if (!foodName.trim()) return;
    addMeal({
      type: 'وجبة مسجلة',
      description: `${foodName.trim()}${foodQty.trim() ? ` (${foodQty.trim()})` : ''}`,
      calories: Number(foodCalories) || 350,
      carbs: Number(foodCarbs) || 35,
      protein: 20,
      fat: 12,
      hungerLevel: hunger,
      patientNote: foodNote.trim() || undefined,
    });
    setFoodName('');
    setFoodQty('');
    setFoodNote('');
    setMealOpen(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setPhotoPreview(dataUrl);
      const [meta, base64] = dataUrl.split(',');
      const mimeMatch = meta.match(/data:(.*?);base64/);
      const mimeType = mimeMatch?.[1] || file.type || 'image/jpeg';

      setAnalyzing(true);
      try {
        const res = await fetch('/api/ai/analyze-meal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64, mimeType }),
        });
        const data = (await res.json()) as { estimate?: MealEstimate; error?: string };
        if (!res.ok || !data.estimate) {
          throw new Error(data.error || 'تعذر تحليل الصورة.');
        }
        setEstimate(data.estimate);
      } catch (err) {
        setAnalysisError(err instanceof Error ? err.message : 'تعذر تحليل صورة الوجبة حالياً.');
      } finally {
        setAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAcceptEstimate = () => {
    if (!estimate) return;
    addMeal({
      type: estimate.title,
      description: estimate.ingredients,
      calories: estimate.calories,
      carbs: estimate.carbs,
      protein: estimate.protein,
      fat: estimate.fat,
      alternativeTip: estimate.glycemicNote,
    });
    setCameraOpen(false);
  };

  const liters = (state.waterCups * 0.25).toFixed(2).replace(/\.00$/, '');

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title */}
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-xl font-bold text-on-surface">
          النظام الغذائي ومتابعة الأكل
        </h1>
        <div className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold">
          <BadgeCheck className="w-4 h-4 shrink-0" />
          <span>
            خطة مخصصة للسكري النوع الثاني • إشراف {state.doctorName}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Nutrition Summary + Water + Actions */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-lg font-bold text-on-surface">
                الملخص الغذائي والالتزام
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSummaryMode('daily')}
                  aria-pressed={summaryMode === 'daily'}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    summaryMode === 'daily'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  يومي
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryMode('weekly')}
                  aria-pressed={summaryMode === 'weekly'}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    summaryMode === 'weekly'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  أسبوعي
                </button>
              </div>
            </header>

            <div className="flex items-center justify-between gap-3 bg-surface-container-low rounded-xl p-4">
              <div>
                <p className="text-xs text-on-surface-variant">السعرات التقديرية</p>
                <div className="flex items-baseline gap-1.5 mt-0.5" dir="ltr">
                  <span className="font-mono text-2xl font-bold text-primary tabular-nums">
                    {displayStats.calories.toLocaleString()}
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    / {displayStats.targetCal.toLocaleString()} kcal
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>التزام {displayStats.adherence}%</span>
              </span>
            </div>

            {/* Macros Breakdown */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-surface-container-low p-3 flex flex-col gap-0.5">
                <span className="text-xs text-on-surface-variant">كربوهيدرات</span>
                <span className="font-mono text-base font-bold text-primary tabular-nums" dir="ltr">
                  {displayStats.carbs}g
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  من {displayStats.targetCarbs}g
                </span>
              </div>
              <div className="rounded-xl bg-surface-container-low p-3 flex flex-col gap-0.5">
                <span className="text-xs text-on-surface-variant">بروتينات</span>
                <span className="font-mono text-base font-bold text-on-surface tabular-nums" dir="ltr">
                  {displayStats.protein}g
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  من {displayStats.targetProtein}g
                </span>
              </div>
              <div className="rounded-xl bg-surface-container-low p-3 flex flex-col gap-0.5">
                <span className="text-xs text-on-surface-variant">دهون صحية</span>
                <span className="font-mono text-base font-bold text-on-surface tabular-nums" dir="ltr">
                  {displayStats.fat}g
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  من {displayStats.targetFat}g
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-vivid transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>تصوير الوجبة</span>
              </button>
              <button
                type="button"
                onClick={() => setMealOpen(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary-container text-on-primary-container border border-outline-variant text-xs font-semibold hover:bg-secondary-container transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل وجبة</span>
              </button>
            </div>
          </article>

          {/* Water Intake Tracker */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-on-surface">متابعة شرب الماء</h2>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {state.waterCups} من 8 أكواب ({liters} لتر)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addWaterCup}
              className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-vivid transition-colors shrink-0"
            >
              + كوب
            </button>
          </article>

          {/* Weekly Meal Plan & Shopping List Actions */}
          <div className="grid grid-cols-2 gap-3 items-stretch">
            <button
              type="button"
              onClick={() => setPlanOpen(true)}
              className="min-h-[50px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center gap-2 text-xs font-semibold text-on-surface hover:border-primary transition-colors"
            >
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <span>جدول الوجبات</span>
            </button>
            <button
              type="button"
              onClick={() => setShopOpen(true)}
              className="min-h-[50px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center gap-2 text-xs font-semibold text-on-surface hover:border-primary transition-colors"
            >
              <ShoppingCart className="w-4 h-4 text-primary shrink-0" />
              <span>قائمة التسوق</span>
            </button>
          </div>
        </div>

        {/* Today's Meals & Post-Meal Glucose Linking */}
        <section className="lg:col-span-7 flex flex-col gap-3" aria-labelledby="meals-heading">
          <h2 id="meals-heading" className="font-headline text-lg font-bold text-on-surface">
            الوجبات اليومية والأثر على السكر
          </h2>

          <div className="flex flex-col gap-3">
            {state.meals.map((meal) => {
              const delta =
                meal.glucoseBefore !== undefined && meal.glucoseAfter !== undefined
                  ? meal.glucoseAfter - meal.glucoseBefore
                  : null;
              const isHighSpike = delta !== null && delta >= 50;

              return (
                <article
                  key={meal.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex flex-col gap-3"
                >
                  <header className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-on-surface">
                        {meal.type} • {meal.time}
                      </h3>
                      <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                        {meal.description}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        isHighSpike ? 'text-warning' : 'text-primary'
                      }`}
                      dir="ltr"
                    >
                      {meal.calories} kcal
                    </span>
                  </header>

                  {delta !== null && (
                    <div
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isHighSpike
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      <span className="tabular-nums">
                        أثر السكر: قبل {meal.glucoseBefore} ← بعد ساعتين {meal.glucoseAfter} (+{delta})
                      </span>
                      <span>{isHighSpike ? `كارب ${meal.carbs}g` : meal.hungerLevel || 'شبع مريح'}</span>
                    </div>
                  )}

                  {(meal.patientNote || meal.alternativeTip) && (
                    <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                      {meal.patientNote && (
                        <p className="text-xs text-on-surface">
                          <strong>ملاحظة المريض:</strong> {meal.patientNote}
                        </p>
                      )}
                      {meal.alternativeTip && (
                        <p className="text-xs font-semibold text-primary">
                          {meal.alternativeTip}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Camera / AI Photo Recognition Modal */}
      <ModalWrapper open={cameraOpen} onClose={() => setCameraOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            التعرف التقديري على الوجبة
          </h2>
          <button
            type="button"
            onClick={() => setCameraOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-dashed border-primary bg-primary-container/50 text-primary text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary-container transition-colors"
        >
          <Upload className="w-4 h-4" />
          <span>رفع أو التقاط صورة وجبة لتحليلها بالذكاء الاصطناعي</span>
        </button>

        {photoPreview && (
          <img
            src={photoPreview}
            alt="صورة الوجبة المرفوعة"
            className="w-full h-40 object-cover rounded-xl border border-outline-variant"
          />
        )}

        {analyzing && (
          <div className="p-4 rounded-xl bg-surface-container-low flex items-center justify-center gap-2 text-sm text-primary font-semibold">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري تحليل مكونات الوجبة والكربوهيدرات...</span>
          </div>
        )}

        {analysisError && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {analysisError}
          </div>
        )}

        {!analyzing && estimate && (
          <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant flex flex-col items-center gap-2 text-center">
            <Camera className="w-8 h-8 text-primary" />
            <p className="text-sm font-bold text-on-surface">{estimate.title}</p>
            <p className="text-xs text-on-surface-variant">{estimate.ingredients}</p>
            <p className="font-mono text-xs font-bold text-primary tabular-nums" dir="ltr">
              {estimate.calories} kcal • {estimate.carbs}g كارب • {estimate.protein}g بروتين • {estimate.fat}g دهون
            </p>
            <p className="text-xs text-on-surface-variant mt-1">{estimate.glycemicNote}</p>
          </div>
        )}

        <button
          type="button"
          disabled={analyzing || !estimate}
          onClick={handleAcceptEstimate}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid disabled:opacity-50 transition-colors"
        >
          اعتماد وإضافة للوجبات
        </button>
      </ModalWrapper>

      {/* Manual Meal Entry Modal */}
      <ModalWrapper open={mealOpen} onClose={() => setMealOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">تسجيل وجبة جديدة</h2>
          <button
            type="button"
            onClick={() => setMealOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            placeholder="اسم الطعام (مثلاً: تمن ومرق)"
            className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
          />
          <input
            type="text"
            value={foodQty}
            onChange={(e) => setFoodQty(e.target.value)}
            placeholder="الكمية (مثلاً: 150 غرام)"
            className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">السعرات (kcal)</label>
            <input
              type="number"
              value={foodCalories}
              onChange={(e) => setFoodCalories(e.target.value)}
              dir="ltr"
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-sm text-on-surface text-center"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">الكربوهيدرات (g)</label>
            <input
              type="number"
              value={foodCarbs}
              onChange={(e) => setFoodCarbs(e.target.value)}
              dir="ltr"
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-sm text-on-surface text-center"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">مؤشر الجوع والشبع:</span>
          <div className="flex flex-wrap gap-2">
            {(['جائع جداً', 'شبع مريح', 'امتلاء زائد'] as HungerLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setHunger(lvl)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  hunger === lvl
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={foodNote}
          onChange={(e) => setFoodNote(e.target.value)}
          placeholder="ملاحظة حول تأثير الطعام على السكر..."
          className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
        />

        <button
          type="button"
          onClick={handleSaveManualMeal}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid transition-colors"
        >
          حفظ الوجبة
        </button>
      </ModalWrapper>

      {/* Weekly Plan Modal */}
      <ModalWrapper open={planOpen} onClose={() => setPlanOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            جدول الوجبات الأسبوعي
          </h2>
          <button
            type="button"
            onClick={() => setPlanOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="p-3.5 rounded-xl bg-surface-container-low">
            <p className="text-sm font-bold text-on-surface">السبت — الأربعاء</p>
            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
              فطور: بيض وخبز شعير • غداء: سمك مشوي وبرغل • عشاء: زبادي وخضار
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-container-low">
            <p className="text-sm font-bold text-on-surface">الخميس — الجمعة</p>
            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
              فطور: جبن قليل الدسم • غداء: صدر دجاج مشوي وسلطة • عشاء: شوربة عدس
            </p>
          </div>
        </div>
      </ModalWrapper>

      {/* Shopping List Modal */}
      <ModalWrapper open={shopOpen} onClose={() => setShopOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            قائمة التسوق الأسبوعية
          </h2>
          <button
            type="button"
            onClick={() => setShopOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {state.shoppingList.map((item) => (
            <label
              key={item.id}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-low text-sm cursor-pointer"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleShoppingItem(item.id)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span className={item.checked ? 'line-through text-on-surface-variant' : 'text-on-surface'}>
                {item.label}
              </span>
            </label>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/60">
          <input
            type="text"
            value={newShopItem}
            onChange={(e) => setNewShopItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newShopItem.trim()) {
                addShoppingItem(newShopItem);
                setNewShopItem('');
              }
            }}
            placeholder="أضف صنفاً جديداً..."
            className="flex-1 rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              if (!newShopItem.trim()) return;
              addShoppingItem(newShopItem);
              setNewShopItem('');
            }}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold shrink-0"
          >
            إضافة
          </button>
        </div>
      </ModalWrapper>
    </div>
  );
};
