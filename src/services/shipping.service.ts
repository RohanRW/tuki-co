import { parseJsonString } from '@/lib/database/json';
import type { ShippingZoneInput } from '@/lib/validation/shipping';
import { shippingRepo } from '@/repositories/shipping.repo';
import { auditService } from './audit.service';
import { revalidateStorefront } from './revalidate.service';

export const shippingService = {
  async listZones(activeOnly = false) {
    return shippingRepo.listAll(activeOnly);
  },

  async resolveZoneForCity(city?: string | null, preferredZoneId?: string | null) {
    const zones = await shippingRepo.listAll(true);
    if (zones.length === 0) return null;

    if (preferredZoneId) {
      const exact = zones.find((z) => z.id === preferredZoneId);
      if (exact) return exact;
    }

    if (city) {
      const needle = city.trim().toLowerCase();
      const matched = zones.find((z) => {
        const cities = parseJsonString<string[]>(z.citiesJson, []);
        return cities.some((c) => c.toLowerCase() === needle);
      });
      if (matched) return matched;
    }

    // Fallback to the broadest / last active shipping zone (e.g. Outside Dhaka)
    return zones[zones.length - 1]!;
  },

  calculateCharge(
    zone: { chargeMinor: number; freeShippingThreshold: number | null } | null,
    subtotalMinor: number
  ): { deliveryChargeMinor: number; freeShippingRemainingMinor: number | null } {
    if (!zone || subtotalMinor <= 0) {
      return { deliveryChargeMinor: 0, freeShippingRemainingMinor: null };
    }
    if (zone.freeShippingThreshold != null && subtotalMinor >= zone.freeShippingThreshold) {
      return { deliveryChargeMinor: 0, freeShippingRemainingMinor: 0 };
    }
    const remaining =
      zone.freeShippingThreshold != null
        ? Math.max(0, zone.freeShippingThreshold - subtotalMinor)
        : null;
    return {
      deliveryChargeMinor: zone.chargeMinor,
      freeShippingRemainingMinor: remaining,
    };
  },

  async create(input: ShippingZoneInput, actor: { id: string; email: string; ip?: string }) {
    const created = await shippingRepo.create(input);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'CREATE',
      entityType: 'ShippingZone',
      entityId: created.id,
      summary: `Created shipping zone "${created.name}"`,
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return created;
  },

  async update(id: string, input: ShippingZoneInput, actor: { id: string; email: string; ip?: string }) {
    const updated = await shippingRepo.update(id, input);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'UPDATE',
      entityType: 'ShippingZone',
      entityId: id,
      summary: `Updated shipping zone "${updated.name}"`,
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return updated;
  },

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await shippingRepo.findById(id);
    if (!existing) throw new Error('Shipping zone not found');
    await shippingRepo.remove(id);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'DELETE',
      entityType: 'ShippingZone',
      entityId: id,
      summary: `Deleted shipping zone "${existing.name}"`,
      ipAddress: actor.ip,
    });
    revalidateStorefront();
  },
};
