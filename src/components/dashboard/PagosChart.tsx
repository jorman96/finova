"use client";

import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { es } from "date-fns/locale";

import { businessDate } from "@/lib/business-date";

interface PagosChartProps {
  data: any[];
  timeZone?: string;
}

export function PagosChart({ data, timeZone }: PagosChartProps) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Agrupar por fecha (día)
    const grouped = data.reduce((acc: any, pago) => {
      if (pago.anulado) return acc;
      const input = pago.fechaStr || pago.fecha;
      if (!input) return acc;
      const dateValue = input.toDate ? input.toDate() : new Date(input);
      if (Number.isNaN(dateValue.getTime())) return acc;
      const dateStr = typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input) ? input : businessDate(dateValue, timeZone);
      const dateObj = new Date(dateStr + 'T12:00:00');
      const monto = Number(pago.monto);
      if (!Number.isFinite(monto)) return acc;
      
      if (!acc[dateStr]) {
        acc[dateStr] = { dateStr, dateObj, monto: 0 };
      }
      acc[dateStr].monto = Math.round((acc[dateStr].monto + monto) * 100) / 100;
      return acc;
    }, {});

    // Convertir a array y ordenar crónológicamente
    const sortedArray = Object.values(grouped).sort(
      (a: any, b: any) => a.dateObj.getTime() - b.dateObj.getTime()
    );

    // Formatear para recharts
    return sortedArray.map((item: any) => ({
      name: format(item.dateObj, "dd MMM", { locale: es }),
      Recaudado: item.monto,
    }));
  }, [data, timeZone]);

  if (chartData.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground bg-muted/10 rounded-md">
        No hay cobros en el período seleccionado. Selecciona Histórico para consultar los cobros anteriores.
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full pt-4">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 250 }}>
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorRecaudado" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis 
            dataKey="name" 
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            dy={10}
          />
          <YAxis 
            tickFormatter={(value) => `$${value}`}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip 
            formatter={(value: any) => [`$${Number(value || 0).toFixed(2)}`, "Recaudado"]}
            contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--background)' }}
          />
          <Area 
            type="monotone" 
            dataKey="Recaudado" 
            stroke="var(--primary)" 
            strokeWidth={3}
            dot={{ r: 4, fill: "var(--primary)" }}
            isAnimationActive={false}
            fillOpacity={1} 
            fill="url(#colorRecaudado)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
