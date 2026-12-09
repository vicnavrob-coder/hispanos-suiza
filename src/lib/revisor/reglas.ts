/**
 * Motor de reglas: todas las cuentas se hacen aquí, con código, nunca con el modelo.
 * Derecho suizo (estado 2026). Cada hallazgo lleva su base legal y su nivel de confianza.
 */
import type { Expediente, Hallazgo, Resultado, Nomina, Contrato } from "./schema";
import { aDia, aIso, diasDeRangos, rangosDeDias, sumarDias, fmtFecha, mesesEntre } from "./fechas";

const r2 = (n: number) => Math.round(n * 100) / 100;
const chf = (n: number) => n.toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Salario máximo asegurado UVG (art. 22 UVV), vigente desde 2016. */
export const SALARIO_MAX_ASEGURADO = 148_200;

const TIPOS_SALARIO = new Set(["salario", "plus", "vacaciones", "13a"]);

function tasaImpuesto(exp: Expediente): number {
  // La tasa más reciente aplicada (la que se usará en lo pendiente).
  const conTasa = [...exp.nominas].filter((n) => n.tasaImpuestoFuente != null).sort(ordenNomina);
  return conTasa.length ? conTasa[conTasa.length - 1].tasaImpuestoFuente! / 100 : 0;
}

function sumaCotizaciones(c: Contrato | null): number {
  return c ? c.cotizaciones.reduce((s, x) => s + x.porcentaje, 0) / 100 : 0;
}

/** Lo cobrado de verdad con una nómina: el saldo final más los anticipos (à Konto) que ya se pagaron aparte. */
export const cobradoNomina = (n: Nomina) => r2(n.neto - n.lineas.filter((l) => l.tipo === "anticipo").reduce((s, l) => s + l.importe, 0));

const ordenNomina = (a: Nomina, b: Nomina) => a.anio * 12 + a.mes - (b.anio * 12 + b.mes);
/** Último día del mes ANTERIOR a la nómina (lo que ya debería estar liquidado sin discusión). */
const finMesAnterior = (n: Nomina) => aIso(Math.round(Date.UTC(n.anio, n.mes - 1, 1) / 86_400_000) - 1);
const nombreMes = (m: number) =>
  ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][m - 1];

export function revisar(exp: Expediente): Resultado {
  const h: Hallazgo[] = [];
  const qst = tasaImpuesto(exp);
  const cot = sumaCotizaciones(exp.contrato);
  const nominas = [...exp.nominas].sort(ordenNomina);

  // 1. Aritmética de cada nómina ------------------------------------------------
  for (const n of nominas) {
    const suma = r2(n.lineas.reduce((s, l) => s + l.importe, 0));
    if (Math.abs(suma - n.neto) > 0.1) {
      h.push({
        id: `aritmetica-${n.anio}-${n.mes}`,
        tipo: "revisar",
        titulo: `La nómina de ${nombreMes(n.mes)} no cuadra`,
        explicacion: `Sumando todas las líneas salen ${chf(suma)} CHF, pero la nómina dice ${chf(n.neto)} CHF (diferencia ${chf(r2(n.neto - suma))}).`,
        importeBruto: null,
        importeNeto: r2(suma - n.neto) > 0 ? r2(suma - n.neto) : null,
        baseLegal: ["Art. 323b OR (la empresa debe entregar una nómina detallada)"],
        confianza: "media",
        aQuien: "empresa",
        accion: "Pedir a la empresa que explique la diferencia.",
      });
    }
  }

  // 2. Cotizaciones sociales ------------------------------------------------------
  for (const n of nominas) {
    const base = n.lineas.filter((l) => TIPOS_SALARIO.has(l.tipo)).reduce((s, l) => s + l.importe, 0);
    const cotiz = -n.lineas.filter((l) => l.tipo === "cotizacion").reduce((s, l) => s + l.importe, 0);
    const taggeld = n.lineas.filter((l) => l.tipo === "taggeld").reduce((s, l) => s + l.importe, 0);
    if (base <= 0 && taggeld > 0 && cotiz > 0.5) {
      h.push({
        id: `cotiz-taggeld-${n.anio}-${n.mes}`,
        tipo: "debe",
        titulo: `Cotizaciones descontadas sobre la indemnización de ${nombreMes(n.mes)}`,
        explicacion: `La indemnización diaria del seguro no paga AHV/ALV ni otras cotizaciones, y aun así te descontaron ${chf(cotiz)} CHF.`,
        importeBruto: r2(cotiz),
        importeNeto: r2(cotiz),
        baseLegal: ["Art. 6 ap. 2 letra b AHVV"],
        confianza: "alta",
        aQuien: "empresa",
        accion: "Reclamar la devolución de esas cotizaciones.",
      });
    }
    if (base > 0 && exp.contrato && cot > 0) {
      const esperado = base * cot;
      if (Math.abs(cotiz - esperado) > Math.max(2, esperado * 0.03)) {
        h.push({
          id: `cotiz-${n.anio}-${n.mes}`,
          tipo: cotiz > esperado ? "debe" : "revisar",
          titulo: `Cotizaciones de ${nombreMes(n.mes)} distintas de las del contrato`,
          explicacion: `Según el contrato (${(cot * 100).toFixed(2)} %) tocaban ${chf(esperado)} CHF sobre ${chf(base)} CHF, y te descontaron ${chf(cotiz)} CHF.`,
          importeBruto: cotiz > esperado ? r2(cotiz - esperado) : null,
          importeNeto: cotiz > esperado ? r2(cotiz - esperado) : null,
          baseLegal: ["Contrato de trabajo / de misión", "Art. 322 OR"],
          confianza: "media",
          aQuien: "empresa",
          accion: "Pedir el detalle de cada cotización.",
        });
      }
    }
  }

  // 3. Otros descuentos raros -------------------------------------------------------
  for (const n of nominas)
    for (const l of n.lineas.filter((l) => l.tipo === "otro_descuento"))
      h.push({
        id: `desc-${n.anio}-${n.mes}-${l.concepto}`,
        tipo: "revisar",
        titulo: `Descuento «${l.concepto}» en ${nombreMes(n.mes)}: ${chf(-l.importe)} CHF`,
        explicacion: "No es una cotización ni un impuesto. Solo es legal si lo pactaste o si es un gasto tuyo que la empresa adelantó.",
        importeBruto: null,
        importeNeto: null,
        baseLegal: ["Art. 323b ap. 2 OR (compensaciones en el salario)", "Art. 327a OR (gastos a cargo del empleador)"],
        confianza: "baja",
        aQuien: "empresa",
        accion: "Pedir el justificante y la base de ese descuento.",
      });

  // 4. Accidente: tarifa diaria, días cubiertos, días de espera -----------------------
  let tarifa: Resultado["tarifa"] = null;
  let pendienteNeto = 0;
  const acc = exp.accidente;
  const c = exp.contrato;
  const lineasTaggeld = nominas.flatMap((n) => n.lineas.filter((l) => l.tipo === "taggeld").map((l) => ({ ...l, n })));

  if (acc) {
    // 4a. Tarifa pagada (la más repetida entre las líneas a tasa completa)
    const tasas = lineasTaggeld.map((l) => l.tasa).filter((t): t is number => t != null);
    const pagada = tasas.length ? Math.max(...tasas) : null;
    if (c?.salarioHoraBase && c.horasSemanales) {
      const b = c.salarioHoraBase;
      const p13 = (c.porcentaje13a ?? 0) / 100;
      const pvac = ((c.porcentajeVacaciones ?? 0) + (c.porcentajeFestivos ?? 0)) / 100;
      const horasDecl = acc.horasSemanalesDeclaradas ?? c.horasSemanales;
      const t = (hora: number, horas: number) => r2(Math.min(hora * horas * 52, SALARIO_MAX_ASEGURADO) / 365 * 0.8);
      const hip = [
        { nombre: `Base + 13.ª, ${c.horasSemanales} h/sem (contrato)`, tarifa: t(b * (1 + p13), c.horasSemanales) },
        { nombre: `Solo base, ${c.horasSemanales} h/sem`, tarifa: t(b, c.horasSemanales) },
        { nombre: `Base + vacaciones/festivos + 13.ª, ${c.horasSemanales} h/sem`, tarifa: t(b * (1 + p13 + pvac), c.horasSemanales) },
      ];
      if (horasDecl !== c.horasSemanales) {
        hip.push({ nombre: `Solo base, ${horasDecl} h/sem (declaración)`, tarifa: t(b, horasDecl) });
        hip.push({ nombre: `Base + 13.ª, ${horasDecl} h/sem (declaración)`, tarifa: t(b * (1 + p13), horasDecl) });
      }
      const conCoinc = hip.map((x) => ({ ...x, coincide: pagada != null && Math.abs(x.tarifa - pagada) <= 0.25 }));
      tarifa = { pagada, hipotesis: conCoinc };
      const correcta = conCoinc[0]; // criterio Suva para salario por horas: base + 13.ª, vacaciones ya en las 52 semanas
      if (pagada != null) {
        if (correcta.coincide) {
          h.push({
            id: "tarifa",
            tipo: "ok",
            titulo: `La tarifa diaria (${chf(pagada)} CHF) cuadra con tu contrato`,
            explicacion: `Sale de tu sueldo base más la paga 13.ª con ${c.horasSemanales} h/semana: ${chf(correcta.tarifa)} CHF/día al 80 %. Las vacaciones no se suman porque, en el sueldo por horas, ya cuentan al multiplicar por 52 semanas. Solo la Suva puede confirmarlo con su cálculo.`,
            importeBruto: null,
            importeNeto: null,
            baseLegal: ["Art. 15 y 17 UVG", "Art. 22 UVV"],
            confianza: "media",
            aQuien: "aseguradora",
            accion: `Pedir a ${acc.aseguradora} el cálculo del Taggeld («Taggeldabrechnung») para confirmarlo.`,
          });
        } else if (pagada < correcta.tarifa - 0.25) {
          const dias = lineasTaggeld.reduce((s, l) => s + (l.cantidad ?? 0) * ((l.tasa ?? pagada) / pagada), 0);
          const dif = r2((correcta.tarifa - pagada) * dias);
          h.push({
            id: "tarifa",
            tipo: "debe",
            titulo: `La tarifa diaria es baja: ${chf(pagada)} en vez de unos ${chf(correcta.tarifa)} CHF`,
            explicacion: `Con tu contrato (base ${chf(b)} + 13.ª ${(p13 * 100).toFixed(2)} %, ${c.horasSemanales} h/semana) el 80 % sale a ${chf(correcta.tarifa)} CHF/día. Por ${r2(dias)} días pagados son ${chf(dif)} CHF brutos de menos.`,
            importeBruto: dif,
            importeNeto: r2(dif * (1 - qst)),
            baseLegal: ["Art. 15 y 17 UVG", "Art. 22 UVV", "Art. 19 ap. 2 ATSG"],
            confianza: "media",
            aQuien: "aseguradora",
            accion: `Pedir a ${acc.aseguradora} el cálculo del Taggeld y la corrección con efecto retroactivo.`,
          });
        }
      }
    }

    // 4b. Días de indemnización: desde el 3.er día tras el accidente, según certificados
    const inicioTaggeld = sumarDias(acc.fecha, 3);
    const certs = exp.certificados.filter((x) => x.motivo !== "enfermedad");
    const pctDia = new Map<number, number>();
    for (const x of certs)
      for (let d = Math.max(aDia(x.desde), aDia(inicioTaggeld)); d <= aDia(x.hasta); d++) pctDia.set(d, x.porcentajeIncapacidad);
    const pagados = diasDeRangos(lineasTaggeld.filter((l) => l.desde && l.hasta).map((l) => ({ desde: l.desde!, hasta: l.hasta! })));
    const ultimaNomina = nominas[nominas.length - 1];
    // Lo que falta del último mes liquidado suele llegar en la nómina siguiente (certificados que llegan tarde):
    // solo se reclama lo que falta de meses anteriores.
    const finPagado = ultimaNomina ? aDia(finMesAnterior(ultimaNomina)) : 0;
    const tarifaDia = pagada ?? tarifa?.hipotesis[0].tarifa ?? 0;

    const faltan = [...pctDia.keys()].filter((d) => !pagados.has(d));
    const faltanAtrasados = faltan.filter((d) => d <= finPagado);
    const faltanFuturos = faltan.filter((d) => d > finPagado);

    // Días de meses ya liquidados que no se pagaron: reclamables
    for (const r of rangosDeDias(faltanAtrasados)) {
      const bruto = r2(Array.from({ length: r.dias }, (_, i) => (pctDia.get(aDia(r.desde) + i) ?? 100) / 100).reduce((a, b) => a + b, 0) * tarifaDia);
      h.push({
        id: `dias-${r.desde}`,
        tipo: "debe",
        titulo: `Días de baja sin pagar: ${fmtFecha(r.desde)}–${fmtFecha(r.hasta)} (${r.dias} días)`,
        explicacion: `Tienes certificado médico y el mes ya está liquidado, pero esos días no aparecen en ninguna nómina. A ${chf(tarifaDia)} CHF/día.`,
        importeBruto: bruto,
        importeNeto: r2(bruto * (1 - qst)),
        baseLegal: ["Art. 16 UVG (derecho a la indemnización diaria)", "Art. 19 ap. 2 ATSG"],
        confianza: "alta",
        aQuien: "empresa",
        accion: "Reclamarlos a la empresa; si dice que la Suva no ha pagado, preguntar a la Suva.",
      });
    }
    // Días aún no liquidados: llegan con la próxima nómina
    for (const r of rangosDeDias(faltanFuturos)) {
      const bruto = r2(Array.from({ length: r.dias }, (_, i) => (pctDia.get(aDia(r.desde) + i) ?? 100) / 100).reduce((a, b) => a + b, 0) * tarifaDia);
      const vencido = aDia(r.hasta) <= aDia(exp.hoy);
      pendienteNeto += r2(bruto * (1 - qst));
      h.push({
        id: `pend-${r.desde}`,
        tipo: "pendiente",
        titulo: `Días de baja por cobrar: ${fmtFecha(r.desde)}–${fmtFecha(r.hasta)} (${r.dias} días)`,
        explicacion: `Están cubiertos por el certificado y todavía no han entrado en ninguna nómina${vencido ? "" : " (algunos días aún no han pasado)"}. Deberían llegar en la próxima nómina.`,
        importeBruto: bruto,
        importeNeto: r2(bruto * (1 - qst)),
        baseLegal: ["Art. 16 UVG"],
        confianza: "alta",
        aQuien: "empresa",
        accion: "Comprobar que aparecen en la próxima nómina.",
      });
    }

    // Días pagados sin certificado
    const sinCert = [...pagados].filter((d) => d >= aDia(inicioTaggeld) && !pctDia.has(d));
    if (certs.length && sinCert.length)
      for (const r of rangosDeDias(sinCert))
        h.push({
          id: `sincert-${r.desde}`,
          tipo: "revisar",
          titulo: `Días pagados sin certificado: ${fmtFecha(r.desde)}–${fmtFecha(r.hasta)}`,
          explicacion: "Te los han pagado, pero no tengo el certificado médico de esos días. Si la aseguradora lo revisa, podría pedir que se devuelvan.",
          importeBruto: null,
          importeNeto: null,
          baseLegal: ["Art. 28 ATSG (deber de colaborar)"],
          confianza: "media",
          aQuien: null,
          accion: "Pedir a la médica o al hospital el certificado de esos días y guardarlo.",
        });

    // 4c. Día del accidente y los dos siguientes (días de espera)
    const diaAcc = aDia(acc.fecha);
    const salarioDiaAcc = nominas.some((n) =>
      n.lineas.some((l) => TIPOS_SALARIO.has(l.tipo) && l.desde && l.hasta && aDia(l.desde) <= diaAcc && diaAcc <= aDia(l.hasta)),
    );
    if (!salarioDiaAcc && c?.salarioHoraBase) {
      let horas: number | null = null;
      if (acc.horaAccidente) {
        const [hh, mm] = acc.horaAccidente.split(":").map(Number);
        horas = Math.max(0, hh + mm / 60 - 7);
        if (horas > 5) horas -= 0.5; // pausa
      }
      const hora = c.salarioHoraBase * (1 + ((c.porcentaje13a ?? 0) + (c.porcentajeVacaciones ?? 0) + (c.porcentajeFestivos ?? 0)) / 100);
      const bruto = horas != null ? r2(horas * hora) : null;
      h.push({
        id: "dia-accidente",
        tipo: "debe",
        titulo: `Horas trabajadas el día del accidente (${fmtFecha(acc.fecha)})`,
        explicacion:
          horas != null
            ? `Ese día trabajaste unas ${horas.toFixed(2)} h hasta el accidente y no aparecen en ninguna nómina. A ${chf(hora)} CHF/h son ${chf(bruto!)} CHF brutos. Ajusta las horas si empezaste a otra hora.`
            : "Ese día trabajaste hasta el accidente y esas horas no aparecen en ninguna nómina.",
        importeBruto: bruto,
        importeNeto: bruto != null ? r2(bruto * (1 - cot - qst)) : null,
        baseLegal: ["Art. 322 OR (salario por el trabajo hecho)"],
        confianza: horas != null ? "media" : "baja",
        aQuien: "empresa",
        accion: "Reclamar las horas trabajadas ese día con la hoja de horas.",
      });
    }
    if (c) {
      const corto = (c.temporal && (c.duracionMaximaMeses ?? 99) <= 3) || mesesEntre(c.fechaInicio, acc.fecha) < 3;
      const diario = c.salarioHoraBase && c.horasSemanales ? (c.salarioHoraBase * (1 + (c.porcentaje13a ?? 0) / 100) * c.horasSemanales) / 5 : null;
      const bruto = diario ? r2(diario * 0.8 * 2) : null;
      h.push({
        id: "dias-espera",
        tipo: corto ? "revisar" : "debe",
        titulo: `Los dos días siguientes al accidente (${fmtFecha(sumarDias(acc.fecha, 1))} y ${fmtFecha(sumarDias(acc.fecha, 2))})`,
        explicacion: corto
          ? `La aseguradora paga desde el 3.er día. La ley solo obliga a la empresa a pagar el 80 % de los días anteriores si la relación laboral dura o ha durado más de 3 meses, y tu contrato era más corto. Puede que tu convenio colectivo sí lo cubra${bruto ? ` (serían unos ${chf(bruto)} CHF brutos)` : ""}.`
          : `La empresa debe pagar el 80 % de esos días${bruto ? `: unos ${chf(bruto)} CHF brutos` : ""}.`,
        importeBruto: corto ? null : bruto,
        importeNeto: corto || !bruto ? null : r2(bruto * (1 - cot - qst)),
        baseLegal: ["Art. 324a y 324b ap. 3 OR", "Art. 16 ap. 2 UVG", c.sector ? `Convenio colectivo (${c.sector})` : "Convenio colectivo, si existe"],
        confianza: corto ? "baja" : "alta",
        aQuien: corto ? "sindicato" : "empresa",
        accion: corto ? "Preguntar a la empresa o al sindicato si el convenio cubre esos dos días." : "Reclamarlos a la empresa.",
      });
    }

    // 4d. Datos erróneos en la declaración
    if (c && acc.fechaInicioDeclarada && acc.fechaInicioDeclarada !== c.fechaInicio)
      h.push({
        id: "dato-inicio",
        tipo: "revisar",
        titulo: "Fecha de inicio mal en la declaración del accidente",
        explicacion: `La declaración pone ${fmtFecha(acc.fechaInicioDeclarada)}, pero el contrato empieza el ${fmtFecha(c.fechaInicio)}.`,
        importeBruto: null,
        importeNeto: null,
        baseLegal: ["Art. 45 UVG (deber de declarar del empleador)"],
        confianza: "alta",
        aQuien: "empresa",
        accion: "Pedir que lo corrijan ante la aseguradora.",
      });

    // 4e. Secuelas
    h.push({
      id: "secuelas",
      tipo: "revisar",
      titulo: "Si te quedan secuelas: indemnización única",
      explicacion: `Con un daño permanente del 5 % o más, la aseguradora paga ese porcentaje de ${chf(SALARIO_MAX_ASEGURADO)} CHF (5 % = ${chf(SALARIO_MAX_ASEGURADO * 0.05)} CHF). Por debajo del 5 % no se paga.`,
      importeBruto: null,
      importeNeto: null,
      baseLegal: ["Art. 24 y 25 UVG", "Art. 36 UVV y anexo 3"],
      confianza: "alta",
      aQuien: "aseguradora",
      accion: "Antes del alta, preguntar por escrito a la médica si quedarán secuelas permanentes.",
    });
  }

  // 5. Lo que dicen las nóminas frente a lo que llegó al banco -----------------------------
  let banco: Resultado["banco"] = null;
  if (exp.pagos.length && nominas.length) {
    // Una nómina del mes M se paga como tarde a finales de M+1 (con anticipos à Konto durante el mes).
    const ultima = nominas[nominas.length - 1];
    const limite = aIso(Math.round(Date.UTC(ultima.anio, ultima.mes + 1, 0) / 86_400_000));
    const primera = nominas[0];
    const inicio = `${primera.anio}-${String(primera.mes).padStart(2, "0")}-01`;
    const recibidos = exp.pagos.filter((p) => p.fecha >= inicio && p.fecha <= limite);
    const recibido = r2(recibidos.reduce((s, p) => s + p.importe, 0));
    const segunNominas = r2(nominas.reduce((s, n) => s + cobradoNomina(n), 0));
    const ultimoPago = recibidos.length ? recibidos[recibidos.length - 1].fecha : null;
    const plazoCumplido = aDia(exp.hoy) > aDia(limite);
    banco = { recibido, segunNominas, diferencia: r2(segunNominas - recibido), desde: inicio, hasta: limite, ultimoPago };
    const dif = r2(segunNominas - recibido);
    if (dif > 1) {
      h.push({
        id: "banco",
        tipo: plazoCumplido ? "debe" : "revisar",
        titulo: `Te han ingresado ${chf(dif)} CHF menos de lo que dicen las nóminas`,
        explicacion: `Según las nóminas de ${nombreMes(primera.mes)} a ${nombreMes(ultima.mes)} tenías que recibir ${chf(segunNominas)} CHF netos, y en el banco han entrado ${chf(recibido)} CHF entre el ${fmtFecha(inicio)} y el ${fmtFecha(limite)}.${plazoCumplido ? "" : " Puede que falte algún pago que todavía está dentro de plazo."}`,
        importeBruto: null,
        importeNeto: plazoCumplido ? dif : null,
        baseLegal: ["Art. 322 y 323 OR (pago del salario a fin de mes)", "Art. 323b OR"],
        confianza: plazoCumplido ? "alta" : "media",
        aQuien: "empresa",
        accion: plazoCumplido ? "Reclamar la diferencia con las nóminas y los justificantes del banco." : "Volver a comprobarlo cuando acabe el plazo de pago.",
      });
    } else if (dif < -1) {
      h.push({
        id: "banco",
        tipo: "revisar",
        titulo: `En el banco han entrado ${chf(-dif)} CHF más de lo que dicen las nóminas`,
        explicacion: "Suele ser un anticipo (à Konto) de la nómina siguiente. Guárdalo: se descontará en la próxima nómina.",
        importeBruto: null,
        importeNeto: null,
        baseLegal: [],
        confianza: "media",
        aQuien: null,
        accion: "Comprobar que la próxima nómina lo descuenta bien.",
      });
    } else
      h.push({
        id: "banco",
        tipo: "ok",
        titulo: "Lo ingresado en el banco coincide con las nóminas",
        explicacion: `${chf(recibido)} CHF recibidos frente a ${chf(segunNominas)} CHF según las nóminas.`,
        importeBruto: null,
        importeNeto: null,
        baseLegal: [],
        confianza: "alta",
        aQuien: null,
        accion: null,
      });
  }

  // 6. Impuesto en la fuente ------------------------------------------------------------
  const tasasQst = [...new Set(nominas.map((n) => n.tasaImpuestoFuente).filter((x): x is number => x != null))];
  if (tasasQst.length) {
    const anio = nominas[nominas.length - 1].anio;
    h.push({
      id: "qst",
      tipo: "revisar",
      titulo: `Impuesto en la fuente: ${tasasQst.map((x) => x.toFixed(2) + " %").join(" / ")}`,
      explicacion: `Si este año has ganado menos de lo normal o tienes deducciones, puedes pedir una revisión hasta el 31.03.${anio + 1}.`,
      importeBruto: null,
      importeNeto: null,
      baseLegal: ["Art. 137 DBG", "Ley tributaria del cantón"],
      confianza: "media",
      aQuien: "hacienda",
      accion: `Pedir la revisión a la Hacienda del cantón antes del 31.03.${anio + 1} (consúltalo antes con el sindicato).`,
    });
  }

  const debe = h.filter((x) => x.tipo === "debe");
  return {
    hallazgos: h,
    totales: {
      cobradoNeto: r2(nominas.reduce((s, n) => s + cobradoNomina(n), 0)),
      pendienteNeto: r2(pendienteNeto),
      reclamableNeto: r2(debe.reduce((s, x) => s + (x.importeNeto ?? 0), 0)),
      reclamableBruto: r2(debe.reduce((s, x) => s + (x.importeBruto ?? 0), 0)),
    },
    tarifa,
    banco,
  };
}
