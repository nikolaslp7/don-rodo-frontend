import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatFechaDisplay, formatHoraDisplay } from './format';

/**
 * Genera y descarga una Comanda de Cocina en formato Ticket Térmico 80mm
 * con encabezado negro/blanco de alto contraste.
 */
export function generarComandaPDF({ mesa, mesero, fecha, hora, items = [], total, numeroComanda }) {
  const safeItems = Array.isArray(items) ? items : [];
  const calculatedTotal =
    total !== undefined
      ? Number(total)
      : safeItems.reduce((acc, item) => acc + Number(item.subtotal || 0), 0);

  const totalUnidades = safeItems.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);

  // Altura dinámica en mm según cantidad de platos
  const estimatedHeight = Math.max(125, 86 + safeItems.length * 10);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [80, estimatedHeight],
  });

  // Encabezado negro/blanco de alto contraste
  doc.setFillColor(28, 25, 23); // #1C1917
  doc.rect(0, 0, 80, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('RESTAURANTE DON RODO', 40, 8.5, { align: 'center' });

  doc.setFontSize(8.5);
  doc.text('COMANDA DE COCINA', 40, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('Sabor Criollo & Brasas — SJM, Lima', 40, 19, { align: 'center' });

  // Bloque destacado de N° de Mesa
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(28, 25, 23);
  doc.setLineWidth(0.5);
  doc.rect(5, 25, 70, 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(String(mesa || 'MESA').toUpperCase(), 40, 31.6, { align: 'center' });

  // Metadatos del pedido
  let y = 40.5;
  doc.setFontSize(8);
  const printMeta = (label, value) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 5, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value || '—'), 25, y);
    y += 4.6;
  };

  if (numeroComanda) {
    printMeta('Comanda:', `#${numeroComanda}`);
  }
  printMeta('Mesero:', mesero || 'No especificado');
  printMeta('Fecha:', formatFechaDisplay(fecha));
  printMeta('Hora:', formatHoraDisplay(hora));

  // Separador punteado
  doc.setLineDashPattern([1, 1], 0);
  doc.setLineWidth(0.3);
  doc.line(5, y, 75, y);
  doc.setLineDashPattern([], 0);
  y += 3;

  // Tabla de platos y cantidades
  const tableRows = safeItems.map((item) => [
    `${item.cantidad}x`,
    item.nombre_plato || 'Plato',
    formatCurrency(item.subtotal ?? Number(item.precio || 0) * Number(item.cantidad || 1)),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: 4, right: 4 },
    head: [['CANT', 'PLATO / DETALLE', 'SUBTOTAL']],
    body: tableRows,
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      textColor: [0, 0, 0],
      cellPadding: { top: 1.8, bottom: 1.8, left: 1, right: 1 },
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [28, 25, 23],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    columnStyles: {
      0: { cellWidth: 12, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 41 },
      2: { cellWidth: 19, halign: 'right' },
    },
  });

  const finalY = (doc.lastAutoTable?.finalY || y + 15) + 3;

  // Línea separadora y totales
  doc.setLineWidth(0.4);
  doc.line(5, finalY, 75, finalY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Items: ${totalUnidades}`, 5, finalY + 5.5);
  doc.setFontSize(10);
  doc.text(`TOTAL: ${formatCurrency(calculatedTotal)}`, 75, finalY + 5.5, { align: 'right' });

  doc.setLineDashPattern([1, 1], 0);
  doc.setLineWidth(0.3);
  doc.line(5, finalY + 9, 75, finalY + 9);
  doc.setLineDashPattern([], 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('*** ENTREGAR INMEDIATAMENTE A COCINA ***', 40, finalY + 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('Documento interno de control — Don Rodo POS', 40, finalY + 18.5, { align: 'center' });

  const safeMesa = String(mesa || 'mesa').replace(/\s+/g, '');
  const safeDate = String(fecha || '').replace(/-/g, '');
  const safeTime = String(hora || '').replace(/:/g, '').slice(0, 4);
  doc.save(`Comanda_${safeMesa}_${safeDate}_${safeTime}.pdf`);
}

/**
 * Genera y descarga el Reporte Formal de Cierre de Caja en formato A4
 * con encabezado corporativo de Restaurante Don Rodo, tabla de ventas y resumen por mesero.
 */
export function generarCierreCajaPDF({
  pedidos = [],
  incidencias = [],
  periodoLabel = '',
  filtroTipo = 'Diario',
  filtroMesero = 'Todos los meseros',
  generadoPor = 'Administrador',
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Encabezado corporativo Stone 900 (#1C1917)
  doc.setFillColor(28, 25, 23);
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Franja de acento Ají / Terracota (#D97706)
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RESTAURANTE DON RODO', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(214, 211, 209);
  doc.text('Sabor Criollo & Brasas — San Juan de Miraflores, Lima', 14, 21);
  doc.text('Sistema de Gestión de Pedidos, Comandas y Cierre de Caja', 14, 27);

  // Etiqueta derecha del documento
  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('CIERRE DE CAJA', pageWidth - 14, 14, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Reporte ${filtroTipo}`, pageWidth - 14, 20.5, { align: 'right' });
  const nowStr = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  doc.text(`Emitido: ${nowStr}`, pageWidth - 14, 26.5, { align: 'right' });

  // Metadatos del filtro
  doc.setFillColor(245, 245, 244);
  doc.setDrawColor(231, 229, 228);
  doc.roundedRect(14, 41, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setTextColor(28, 25, 23);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Período filtrado:', 18, 47.5);
  doc.setFont('helvetica', 'normal');
  doc.text(periodoLabel || 'Todos', 48, 47.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Mesero:', 110, 47.5);
  doc.setFont('helvetica', 'normal');
  doc.text(filtroMesero, 126, 47.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Responsable:', 18, 53.5);
  doc.setFont('helvetica', 'normal');
  doc.text(generadoPor, 48, 53.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Registros:', 110, 53.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${pedidos.length} pedido(s)`, 129, 53.5);

  // Cálculos KPI (excluyendo pedidos Anulados de ingresos)
  const pagados = pedidos.filter((p) => p.estado_pedido === 'Pagado');
  const enCocina = pedidos.filter((p) => p.estado_pedido === 'En Cocina');
  const anulados = pedidos.filter((p) => p.estado_pedido === 'Anulado');
  const totalPagado = pagados.reduce((acc, p) => acc + Number(p.subtotal || 0), 0);
  const totalEnCocina = enCocina.reduce((acc, p) => acc + Number(p.subtotal || 0), 0);
  const totalAnuladoPedidos = anulados.reduce((acc, p) => acc + Number(p.subtotal || 0), 0);
  const totalIncidenciasMonto =
    incidencias.length > 0
      ? incidencias.reduce((acc, i) => acc + Number(i.monto_afectado || 0), 0)
      : totalAnuladoPedidos;
  const totalGeneral = totalPagado + totalEnCocina;

  // 4 Cajas KPI
  const boxY = 62;
  const boxW = (pageWidth - 28 - 9) / 4;

  const drawKpiBox = (x, title, value, sub, borderColor) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(231, 229, 228);
    doc.roundedRect(x, boxY, boxW, 20, 2, 2, 'FD');
    doc.setFillColor(...borderColor);
    doc.rect(x, boxY, 2.2, 20, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(120, 113, 108);
    doc.text(title.toUpperCase(), x + 4.5, boxY + 6);

    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text(value, x + 4.5, boxY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(120, 113, 108);
    doc.text(sub, x + 4.5, boxY + 17.8);
  };

  drawKpiBox(
    14,
    'Recaudado (Pagado)',
    formatCurrency(totalPagado),
    `${pagados.length} pedido(s) cobrados`,
    [21, 128, 61] // #15803D
  );
  drawKpiBox(
    14 + boxW + 3,
    'Pendiente en Cocina',
    formatCurrency(totalEnCocina),
    `${enCocina.length} pedido(s) activos`,
    [217, 119, 6] // #D97706
  );
  drawKpiBox(
    14 + (boxW + 3) * 2,
    'Monto Anulado',
    formatCurrency(totalIncidenciasMonto),
    `${Math.max(incidencias.length, anulados.length)} anulación(es)`,
    [220, 38, 38] // #DC2626
  );
  drawKpiBox(
    14 + (boxW + 3) * 3,
    'Total Válido',
    formatCurrency(totalGeneral),
    `${pagados.length + enCocina.length} pedido(s) válidos`,
    [28, 25, 23] // #1C1917
  );

  // Tabla detallada de pedidos
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text('1. Detalle de Pedidos del Período', 14, 91);

  const detailRows = pedidos.map((p) => [
    `#${p.id_pedido}`,
    formatFechaDisplay(p.fecha),
    formatHoraDisplay(p.hora),
    p.mesa,
    p.mesero,
    p.nombre_plato,
    String(p.cantidad),
    p.estado_pedido,
    formatCurrency(p.subtotal),
  ]);

  autoTable(doc, {
    startY: 94,
    margin: { left: 14, right: 14 },
    head: [['ID', 'Fecha', 'Hora', 'Mesa', 'Mesero', 'Plato', 'Cant.', 'Estado', 'Subtotal']],
    body:
      detailRows.length > 0
        ? detailRows
        : [['—', '—', '—', '—', 'Sin registros en este período', '—', '0', '—', 'S/ 0.00']],
    foot: [['', '', '', '', '', '', '', 'TOTAL RECAUDADO (PAGADO):', formatCurrency(totalPagado)]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [28, 25, 23],
      lineColor: [231, 229, 228],
    },
    headStyles: {
      fillColor: [28, 25, 23],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [240, 253, 244],
      textColor: [21, 128, 61],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 13, halign: 'center' },
      3: { cellWidth: 16, halign: 'center' },
      4: { cellWidth: 32 },
      5: { cellWidth: 38 },
      6: { cellWidth: 11, halign: 'center' },
      7: { cellWidth: 19, halign: 'center' },
      8: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
  });

  // Resumen por mesero (excluyendo pedidos Anulados del total válido)
  const resumenMap = new Map();
  pedidos.forEach((p) => {
    const key = p.mesero || 'Sin mesero';
    if (!resumenMap.has(key)) {
      resumenMap.set(key, {
        mesero: key,
        cantidadPedidos: 0,
        unidades: 0,
        pagado: 0,
        pendiente: 0,
        total: 0,
      });
    }
    const entry = resumenMap.get(key);
    const sub = Number(p.subtotal || 0);
    if (p.estado_pedido === 'Anulado') {
      return;
    }
    entry.cantidadPedidos += 1;
    entry.unidades += Number(p.cantidad || 0);
    entry.total += sub;
    if (p.estado_pedido === 'Pagado') {
      entry.pagado += sub;
    } else if (p.estado_pedido === 'En Cocina') {
      entry.pendiente += sub;
    }
  });

  const resumenRows = Array.from(resumenMap.values()).map((r) => [
    r.mesero,
    String(r.cantidadPedidos),
    String(r.unidades),
    formatCurrency(r.pagado),
    formatCurrency(r.pendiente),
    formatCurrency(r.total),
  ]);

  let nextY = (doc.lastAutoTable?.finalY || 120) + 10;
  if (nextY > 245) {
    doc.addPage();
    nextY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text('2. Resumen de Ventas por Mesero', 14, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    margin: { left: 14, right: 14 },
    head: [['Mesero Responsable', 'Pedidos', 'Platos', 'Recaudado (Pagado)', 'En Cocina', 'Total General']],
    body:
      resumenRows.length > 0
        ? resumenRows
        : [['Sin movimientos', '0', '0', 'S/ 0.00', 'S/ 0.00', 'S/ 0.00']],
    foot: [
      [
        'TOTAL VÁLIDO',
        String(pagados.length + enCocina.length),
        String(
          pedidos
            .filter((p) => p.estado_pedido !== 'Anulado')
            .reduce((acc, p) => acc + Number(p.cantidad || 0), 0)
        ),
        formatCurrency(totalPagado),
        formatCurrency(totalEnCocina),
        formatCurrency(totalGeneral),
      ],
    ],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
    },
    headStyles: {
      fillColor: [180, 83, 9], // #B45309
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [28, 25, 23],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // 3. Resumen de Incidencias / Anulaciones del Período
  let incY = (doc.lastAutoTable?.finalY || 170) + 10;
  if (incY > 235) {
    doc.addPage();
    incY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(220, 38, 38); // #DC2626
  doc.text('3. Resumen de Incidencias y Anulaciones del Período', 14, incY);

  const incRows =
    incidencias.length > 0
      ? incidencias.map((inc) => [
          `#${inc.id_incidencia}`,
          `${formatFechaDisplay(inc.fecha)} ${formatHoraDisplay(inc.hora)}`,
          inc.mesa || '—',
          inc.nombre_plato || '—',
          inc.tipo_incidencia || '—',
          inc.reportado_por || '—',
          formatCurrency(inc.monto_afectado),
        ])
      : anulados.map((p) => [
          `Ped #${p.id_pedido}`,
          `${formatFechaDisplay(p.fecha)} ${formatHoraDisplay(p.hora)}`,
          p.mesa || '—',
          p.nombre_plato || '—',
          'Pedido Anulado',
          p.mesero || '—',
          formatCurrency(p.subtotal),
        ]);

  autoTable(doc, {
    startY: incY + 3,
    margin: { left: 14, right: 14 },
    head: [['ID', 'Fecha / Hora', 'Mesa', 'Plato', 'Tipo Incidencia', 'Responsable', 'Monto Anulado']],
    body:
      incRows.length > 0
        ? incRows
        : [['—', '—', '—', 'Sin incidencias ni anulaciones en el período', '—', '—', 'S/ 0.00']],
    foot: [
      [
        '',
        '',
        '',
        '',
        '',
        'TOTAL ANULADO:',
        formatCurrency(totalIncidenciasMonto),
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [28, 25, 23],
      lineColor: [254, 202, 202],
    },
    headStyles: {
      fillColor: [220, 38, 38], // #DC2626
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [254, 242, 242],
      textColor: [220, 38, 38],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 36 },
      4: { cellWidth: 36 },
      5: { cellWidth: 30 },
      6: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
  });

  // Firmas y pie de página
  let signY = (doc.lastAutoTable?.finalY || 200) + 20;
  if (signY > 272) {
    doc.addPage();
    signY = 35;
  }
  doc.setDrawColor(168, 162, 158);
  doc.setLineWidth(0.3);
  doc.line(25, signY, 85, signY);
  doc.line(pageWidth - 85, signY, pageWidth - 25, signY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  doc.text('Responsable de Caja', 55, signY + 5, { align: 'center' });
  doc.text('Administración — Restaurante Don Rodo', pageWidth - 55, signY + 5, { align: 'center' });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 113, 108);
    doc.text(
      `Restaurante Don Rodo — Sabor Criollo & Brasas (SJM) | Página ${i} de ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  const cleanLabel = (periodoLabel || 'reporte').replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`Cierre_Caja_DonRodo_${filtroTipo}_${cleanLabel}.pdf`);
}

/**
 * Genera y descarga el Reporte Formal de Incidencias y Anulaciones en formato A4.
 */
export function generarReporteIncidenciasPDF({
  incidencias = [],
  generadoPor = 'Administrador',
  kpis = {},
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Encabezado corporativo Stone 900 (#1C1917)
  doc.setFillColor(28, 25, 23);
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Franja de acento Rojo Incidencia (#DC2626)
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RESTAURANTE DON RODO', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(214, 211, 209);
  doc.text('Sabor Criollo & Brasas — San Juan de Miraflores, Lima', 14, 21);
  doc.text('Control de Calidad, Incidencias y Anulaciones de Pedidos', 14, 27);

  doc.setTextColor(252, 165, 165);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('REPORTE DE INCIDENCIAS', pageWidth - 14, 14, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const nowStr = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' });
  doc.text(`Emitido: ${nowStr}`, pageWidth - 14, 20.5, { align: 'right' });
  doc.text(`Responsable: ${generadoPor}`, pageWidth - 14, 26.5, { align: 'right' });

  // KPIs
  const totalMonto = incidencias.reduce((acc, i) => acc + Number(i.monto_afectado || 0), 0);
  const boxY = 42;
  const boxW = (pageWidth - 28 - 8) / 3;

  const drawBox = (x, title, value, sub, accent) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(231, 229, 228);
    doc.roundedRect(x, boxY, boxW, 20, 2, 2, 'FD');
    doc.setFillColor(...accent);
    doc.rect(x, boxY, 2.2, 20, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(120, 113, 108);
    doc.text(title.toUpperCase(), x + 5, boxY + 6);

    doc.setFontSize(12);
    doc.setTextColor(28, 25, 23);
    doc.text(value, x + 5, boxY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(120, 113, 108);
    doc.text(sub, x + 5, boxY + 17.8);
  };

  drawBox(
    14,
    'Incidencias Hoy',
    String(kpis.hoyCount ?? 0),
    'Registros del día actual',
    [217, 119, 6]
  );
  drawBox(
    14 + boxW + 4,
    'Monto Anulado Hoy',
    formatCurrency(kpis.montoHoy ?? 0),
    'Impacto diario en soles',
    [220, 38, 38]
  );
  drawBox(
    14 + (boxW + 4) * 2,
    'Incidencias del Mes',
    String(kpis.mesCount ?? incidencias.length),
    `Acumulado listado: ${formatCurrency(totalMonto)}`,
    [28, 25, 23]
  );

  // Tabla principal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text('1. Registro Histórico de Incidencias y Anulaciones', 14, 71);

  const rows = incidencias.map((inc) => [
    `#${inc.id_incidencia}`,
    `${formatFechaDisplay(inc.fecha)}\n${formatHoraDisplay(inc.hora)}`,
    inc.mesa || '—',
    inc.nombre_plato || '—',
    inc.tipo_incidencia || '—',
    inc.motivo_detalle || '—',
    formatCurrency(inc.monto_afectado),
    inc.reportado_por || '—',
  ]);

  autoTable(doc, {
    startY: 74,
    margin: { left: 14, right: 14 },
    head: [['ID', 'Fecha / Hora', 'Mesa', 'Plato', 'Tipo', 'Motivo', 'Anulado', 'Responsable']],
    body:
      rows.length > 0
        ? rows
        : [['—', '—', '—', 'Sin incidencias registradas', '—', '—', 'S/ 0.00', '—']],
    foot: [['', '', '', '', '', 'TOTAL ANULADO:', formatCurrency(totalMonto), '']],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.3,
      cellPadding: 2.1,
      textColor: [28, 25, 23],
      lineColor: [231, 229, 228],
    },
    headStyles: {
      fillColor: [28, 25, 23],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [254, 242, 242],
      textColor: [220, 38, 38],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 28 },
      4: { cellWidth: 28 },
      5: { cellWidth: 36 },
      6: { cellWidth: 21, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 23 },
    },
  });

  // Resumen por tipo de incidencia
  const tipoMap = new Map();
  incidencias.forEach((inc) => {
    const key = inc.tipo_incidencia || 'Otro';
    if (!tipoMap.has(key)) {
      tipoMap.set(key, { tipo: key, count: 0, monto: 0 });
    }
    const item = tipoMap.get(key);
    item.count += 1;
    item.monto += Number(inc.monto_afectado || 0);
  });

  const tipoRows = Array.from(tipoMap.values())
    .sort((a, b) => b.monto - a.monto)
    .map((r) => [r.tipo, String(r.count), formatCurrency(r.monto)]);

  let nextY = (doc.lastAutoTable?.finalY || 130) + 10;
  if (nextY > 245) {
    doc.addPage();
    nextY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text('2. Resumen por Tipo de Incidencia', 14, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    margin: { left: 14, right: 14 },
    head: [['Tipo de Incidencia', 'Cantidad', 'Monto Anulado (S/)']],
    body: tipoRows.length > 0 ? tipoRows : [['Sin incidencias', '0', 'S/ 0.00']],
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
    },
    headStyles: {
      fillColor: [220, 38, 38],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 113, 108);
    doc.text(
      `Restaurante Don Rodo — Reporte de Incidencias y Anulaciones | Página ${i} de ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  const todaySlug = new Date().toISOString().slice(0, 10);
  doc.save(`Reporte_Incidencias_DonRodo_${todaySlug}.pdf`);
}
