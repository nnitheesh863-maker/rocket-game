let rapierModule = null;

export class RapierCollisionWorld {
  constructor() {
    this.ready = false;
    this.world = null;
    this.rocketBody = null;
    this.groundCollider = null;
  }

  async init() {
    try {
      if (!rapierModule) {
        const mod = await import('@dimforge/rapier3d-compat');
        await mod.init();
        rapierModule = mod;
      }
      this.world = new rapierModule.World({ x: 0, y: 0, z: 0 });
      const groundDesc = rapierModule.ColliderDesc.cuboid(500, 1, 500).setTranslation(0, -1, 0);
      this.groundCollider = this.world.createCollider(groundDesc);

      const rbDesc = rapierModule.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 2.8, 0);
      this.rocketBody = this.world.createRigidBody(rbDesc);
      const colDesc = rapierModule.ColliderDesc.cylinder(6.0, 1.1);
      this.world.createCollider(colDesc, this.rocketBody);
      this.ready = true;
    } catch {
      this.ready = false;
    }
  }

  syncAndCheckGround(altitudeMeters) {
    if (this.ready && this.rocketBody && this.world) {
      this.rocketBody.setNextKinematicTranslation({ x: 0, y: Math.max(0, altitudeMeters) + 6.0, z: 0 });
      this.world.step();
    }
    return altitudeMeters <= 0.05;
  }

  dispose() {
    if (this.world) {
      this.world.free();
      this.world = null;
    }
    this.ready = false;
  }
}
