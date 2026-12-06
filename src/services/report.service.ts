import { prisma } from '@/lib/database/prisma';

export const reportService = {
  async getOverviewDashboard() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      orders,
      lowStockVariants,
      outOfStockCount,
      totalProducts,
      totalCustomers,
      recentActivity,
    ] = await Promise.all([
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productVariant.findMany({
        where: { isActive: true, stock: { lte: 5 } },
        include: { product: { select: { id: true, name: true, productCode: true } } },
        orderBy: { stock: 'asc' },
        take: 10,
      }),
      prisma.productVariant.count({ where: { isActive: true, stock: { lte: 0 } } }),
      prisma.product.count(),
      prisma.customer.count(),
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);

    const activeOrders = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED');
    const totalRevenueMinor = activeOrders.reduce((s, o) => s + o.totalMinor, 0);
    const pendingOrdersCount = orders.filter((o) => o.status === 'PENDING').length;
    const todayOrdersCount = orders.filter((o) => o.createdAt >= startOfToday).length;
    const todayRevenueMinor = activeOrders
      .filter((o) => o.createdAt >= startOfToday)
      .reduce((s, o) => s + o.totalMinor, 0);

    // Build daily revenue series for the last 14 days
    const dailyMap = new Map<string, { date: string; revenueMinor: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, revenueMinor: 0, orders: 0 });
    }
    for (const o of activeOrders) {
      if (o.createdAt < thirtyDaysAgo) continue;
      const key = o.createdAt.toISOString().slice(0, 10);
      const bucket = dailyMap.get(key);
      if (bucket) {
        bucket.revenueMinor += o.totalMinor;
        bucket.orders += 1;
      }
    }

    return {
      kpis: {
        totalRevenueMinor,
        todayRevenueMinor,
        totalOrdersCount: orders.length,
        todayOrdersCount,
        pendingOrdersCount,
        totalProducts,
        totalCustomers,
        lowStockCount: lowStockVariants.length,
        outOfStockCount,
      },
      revenueSeries: Array.from(dailyMap.values()),
      recentOrders: orders.slice(0, 6),
      lowStockVariants,
      recentActivity,
    };
  },

  async getAnalyticsReport(from?: Date, to?: Date) {
    const dateFilter = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };

    const orders = await prisma.order.findMany({
      where: Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {},
      include: {
        items: {
          include: {
            product: { include: { category: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const nonCancelled = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED');
    const grossRevenueMinor = nonCancelled.reduce((s, o) => s + o.totalMinor, 0);
    const deliveryRevenueMinor = nonCancelled.reduce((s, o) => s + o.deliveryChargeMinor, 0);
    const avgOrderMinor =
      nonCancelled.length > 0 ? Math.round(grossRevenueMinor / nonCancelled.length) : 0;

    const statusCounts: Record<string, number> = {};
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
    }

    const productAgg = new Map<
      string,
      { productCode: string; productName: string; unitsSold: number; revenueMinor: number }
    >();
    const categoryAgg = new Map<string, { categoryName: string; unitsSold: number; revenueMinor: number }>();

    for (const o of nonCancelled) {
      for (const item of o.items) {
        const pKey = item.productCode;
        const prev = productAgg.get(pKey) ?? {
          productCode: item.productCode,
          productName: item.productName,
          unitsSold: 0,
          revenueMinor: 0,
        };
        prev.unitsSold += item.quantity;
        prev.revenueMinor += item.lineTotal;
        productAgg.set(pKey, prev);

        const catName = item.product?.category?.name ?? 'General';
        const cPrev = categoryAgg.get(catName) ?? {
          categoryName: catName,
          unitsSold: 0,
          revenueMinor: 0,
        };
        cPrev.unitsSold += item.quantity;
        cPrev.revenueMinor += item.lineTotal;
        categoryAgg.set(catName, cPrev);
      }
    }

    return {
      summary: {
        totalOrders: orders.length,
        activeOrders: nonCancelled.length,
        grossRevenueMinor,
        deliveryRevenueMinor,
        avgOrderMinor,
        statusCounts,
      },
      topProducts: Array.from(productAgg.values())
        .sort((a, b) => b.revenueMinor - a.revenueMinor)
        .slice(0, 10),
      categoryBreakdown: Array.from(categoryAgg.values()).sort(
        (a, b) => b.revenueMinor - a.revenueMinor
      ),
    };
  },

  async exportOrdersCsv() {
    const orders = await prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    const header = [
      'Order Reference',
      'Date',
      'Customer',
      'Phone',
      'WhatsApp',
      'City',
      'Shipping Zone',
      'Status',
      'Payment Status',
      'Items Count',
      'Subtotal (BDT)',
      'Delivery (BDT)',
      'Total (BDT)',
    ].join(',');

    const escape = (val: string | number | null | undefined) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };

    const rows = orders.map((o) =>
      [
        escape(o.orderReference),
        escape(o.createdAt.toISOString()),
        escape(o.fullName),
        escape(o.phone),
        escape(o.whatsappNumber),
        escape(o.city),
        escape(o.shippingZoneName),
        escape(o.status),
        escape(o.paymentStatus),
        o.items.reduce((s, i) => s + i.quantity, 0),
        (o.subtotalMinor / 100).toFixed(2),
        (o.deliveryChargeMinor / 100).toFixed(2),
        (o.totalMinor / 100).toFixed(2),
      ].join(',')
    );

    return [header, ...rows].join('\n');
  },

  async exportInventoryCsv() {
    const variants = await prisma.productVariant.findMany({
      include: { product: { include: { category: true } } },
      orderBy: [{ stock: 'asc' }, { sku: 'asc' }],
    });

    const header = [
      'Product Code',
      'Product Name',
      'Category',
      'SKU',
      'Size',
      'Color',
      'Available Stock',
      'Reserved Stock',
      'Active',
    ].join(',');

    const escape = (val: string | number | boolean | null | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = variants.map((v) =>
      [
        escape(v.product.productCode),
        escape(v.product.name),
        escape(v.product.category.name),
        escape(v.sku),
        escape(v.size ?? 'Standard'),
        escape(v.colorName ?? 'Default'),
        v.stock,
        v.reservedStock,
        v.isActive ? 'Yes' : 'No',
      ].join(',')
    );

    return [header, ...rows].join('\n');
  },
};
