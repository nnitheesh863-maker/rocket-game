import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    username: z.string().trim().min(2).max(32),
    email: z.string().trim().email(),
    password: z.string().min(6).max(128),
    guestMigration: z.object({
      credits: z.number().min(0).max(50000).optional(),
      unlockedMission: z.number().int().min(1).max(10).optional(),
      completedMissions: z.array(z.number().int().min(1).max(10)).optional()
    }).optional()
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email(),
    password: z.string().min(1)
  })
});

export const profileUpdateSchema = z.object({
  body: z.object({
    username: z.string().trim().min(2).max(32).optional()
  })
});

export const completeMissionSchema = z.object({
  body: z.object({
    missionId: z.number().int().min(1).max(10),
    telemetrySummary: z.object({
      maxAltitude: z.number().min(0),
      maxSpeed: z.number().min(0),
      remainingFuelPct: z.number().min(0).max(100),
      integrityPct: z.number().min(0).max(100),
      durationSec: z.number().min(0),
      landingVelocity: z.number().min(0).optional(),
      success: z.boolean()
    })
  })
});

export const rocketSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(60),
    components: z.record(z.any()),
    fuelCapacity: z.number().min(0).optional(),
    engineConfig: z.record(z.any()).optional(),
    calculatedSpecs: z.record(z.any()).optional()
  })
});

export const purchaseUpgradeSchema = z.object({
  body: z.object({
    upgradeId: z.enum([
      'engine_efficiency',
      'cryo_tanks',
      'composite_airframe',
      'thermal_coatings',
      'avionics_pid'
    ])
  })
});
