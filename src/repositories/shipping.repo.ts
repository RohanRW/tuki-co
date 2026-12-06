import { prisma } from '@/lib/database/prisma';
import { parseJsonString, stringifyJson } from '@/lib/database/json';
import type { ShippingZoneInput } from '@/lib/validation/shipping';

export const shippingRepo = {
  async listAll(activeOnly = false) {
    const zones = await prisma.shippingZone.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: [{ displayPosition: 'asc' }, { name: 'asc' }],
    });
    return zones.map((z) => ({
      ...z,
      cities: parseJsonString<string[]>(z.citiesJson, []),
    }));
  },

  async findById(id: string) {
    const zone = await prisma.shippingZone.findUnique({ where: { id } });
    if (!zone) return null;
    return {
      ...zone,
      cities: parseJsonString<string[]>(zone.citiesJson, []),
    };
  },

  async create(input: ShippingZoneInput) {
    const zone = await prisma.shippingZone.create({
      data: {
        name: input.name,
        description: input.description,
        citiesJson: stringifyJson(input.cities),
        chargeMinor: input.chargeMinor,
        freeShippingThreshold: input.freeShippingThreshold ?? null,
        estimatedDays: input.estimatedDays,
        displayPosition: input.displayPosition,
        isActive: input.isActive,
      },
    });
    return { ...zone, cities: input.cities };
  },

  async update(id: string, input: ShippingZoneInput) {
    const zone = await prisma.shippingZone.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        citiesJson: stringifyJson(input.cities),
        chargeMinor: input.chargeMinor,
        freeShippingThreshold: input.freeShippingThreshold ?? null,
        estimatedDays: input.estimatedDays,
        displayPosition: input.displayPosition,
        isActive: input.isActive,
      },
    });
    return { ...zone, cities: input.cities };
  },

  async remove(id: string) {
    return prisma.shippingZone.delete({ where: { id } });
  },
};
