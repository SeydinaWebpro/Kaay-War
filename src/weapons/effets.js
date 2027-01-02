// Effets de tir (étape 74, Claude A) : une traînée lumineuse entre la bouche du canon et l'impact, et des douilles qui sortent de l'arme.
// Très léger pour un petit PC : les objets sont créés une seule fois puis réutilisés (aucun nouvel objet pendant le jeu).
//   const effets = creerEffets(game);
//   effets.traceur(depart, arrivee);        // depart, arrivee : THREE.Vector3 (monde)
//   effets.douille(supportArme, cote);      // éjecte une douille depuis le support de l'arme (à droite de la culasse)
//   effets.impact(point, surBot);           // étincelles sur un mur (jaune/gris), gouttelettes rouges sur un bot
//   effets.update(dt);                      // une fois par image
const NB_TRACEURS = 8, DUREE_TRACEUR = 0.07;
const NB_DOUILLES = 10, DUREE_DOUILLE = 0.9, GRAVITE = 9.8;
const NB_PARTICULES = 40, DUREE_PARTICULE = 0.4, PAR_IMPACT = 5; // étincelles / gouttelettes des impacts (réutilisées en rond)

export function creerEffets(game) {
  const { THREE } = game;
  const matTraceur = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.8, depthWrite: false });
  const geoTraceur = new THREE.BoxGeometry(0.006, 0.006, 1); // longueur 1 : on l'étire à la bonne taille
  const matDouille = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.6, roughness: 0.4 });
  const geoDouille = new THREE.BoxGeometry(0.012, 0.012, 0.04);

  const geoParticule = new THREE.BoxGeometry(0.02, 0.02, 0.02);
  const matMur = new THREE.MeshBasicMaterial({ color: 0xffc94d });   // étincelle
  const matPoussiere = new THREE.MeshBasicMaterial({ color: 0xb8a88a }); // poussière
  const matSang = new THREE.MeshBasicMaterial({ color: 0xc01818 });  // gouttelette rouge
  const particules = Array.from({ length: NB_PARTICULES }, () => ({ mesh: new THREE.Mesh(geoParticule, matMur), vie: 0, v: new THREE.Vector3() }));
  let prochaineP = 0;
  const traceurs = Array.from({ length: NB_TRACEURS }, () => ({ mesh: new THREE.Mesh(geoTraceur, matTraceur), vie: 0 }));
  const douilles = Array.from({ length: NB_DOUILLES }, () => ({ mesh: new THREE.Mesh(geoDouille, matDouille), vie: 0, v: new THREE.Vector3(), spin: new THREE.Vector3() }));
  for (const e of [...traceurs, ...douilles, ...particules]) { e.mesh.visible = false; e.mesh.frustumCulled = false; game.scene.add(e.mesh); }
  let prochainT = 0, prochaineD = 0;

  const a = new THREE.Vector3(), q = new THREE.Quaternion();

  return {
    traceur(depart, arrivee) {
      const t = traceurs[prochainT]; prochainT = (prochainT + 1) % NB_TRACEURS;
      const longueur = depart.distanceTo(arrivee);
      if (longueur < 0.5) return;
      t.mesh.position.copy(depart).lerp(arrivee, 0.5);
      t.mesh.lookAt(arrivee);
      t.mesh.scale.set(1, 1, longueur);
      t.mesh.visible = true; t.vie = DUREE_TRACEUR;
    },
    douille(support, cote = 1) {
      const d = douilles[prochaineD]; prochaineD = (prochaineD + 1) % NB_DOUILLES;
      support.updateWorldMatrix(true, false);
      d.mesh.position.set(0.035 * cote, 0.035, 0.02);
      support.localToWorld(d.mesh.position);
      support.getWorldQuaternion(q);
      // vers la droite de l'arme, un peu vers le haut et l'arrière, avec un peu de hasard
      d.v.set(cote * (1.4 + Math.random() * 0.8), 1.3 + Math.random() * 0.8, 0.4 + Math.random() * 0.6).applyQuaternion(q);
      d.spin.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
      d.mesh.quaternion.copy(q);
      d.mesh.scale.setScalar(1);
      d.mesh.visible = true; d.vie = DUREE_DOUILLE;
    },
    impact(point, surBot = false) {
      // Les particules partent vers le tireur (la caméra) avec de la dispersion
      const c = game.camera.position;
      let dx = c.x - point.x, dy = c.y - point.y, dz = c.z - point.z;
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      for (let i = 0; i < PAR_IMPACT; i++) {
        const p = particules[prochaineP]; prochaineP = (prochaineP + 1) % NB_PARTICULES;
        p.mesh.material = surBot ? matSang : (i % 2 ? matPoussiere : matMur);
        p.mesh.position.set(point.x + dx * 0.03, point.y + dy * 0.03, point.z + dz * 0.03);
        p.v.set(dx * 1.6 + (Math.random() - 0.5) * 2.2, dy * 1.6 + Math.random() * 1.6, dz * 1.6 + (Math.random() - 0.5) * 2.2);
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true; p.vie = DUREE_PARTICULE * (0.7 + Math.random() * 0.6);
      }
    },
    update(dt) {
      for (const p of particules) {
        if (p.vie <= 0) continue;
        p.vie -= dt;
        p.v.y -= GRAVITE * dt;
        p.mesh.position.addScaledVector(p.v, dt);
        p.mesh.scale.setScalar(Math.max(0.01, Math.min(1, p.vie / 0.15)));
        if (p.vie <= 0) p.mesh.visible = false;
      }
      for (const t of traceurs) {
        if (t.vie <= 0) continue;
        t.vie -= dt;
        if (t.vie <= 0) t.mesh.visible = false;
      }
      for (const d of douilles) {
        if (d.vie <= 0) continue;
        d.vie -= dt;
        d.v.y -= GRAVITE * dt;
        d.mesh.position.addScaledVector(d.v, dt);
        d.mesh.rotation.x += d.spin.x * dt; d.mesh.rotation.y += d.spin.y * dt; d.mesh.rotation.z += d.spin.z * dt;
        if (d.vie < 0.2) d.mesh.scale.setScalar(Math.max(0.01, d.vie / 0.2)); // elle rétrécit à la fin au lieu de disparaître d'un coup
        if (d.vie <= 0) d.mesh.visible = false;
      }
    },
    // pour les tests
    _traceurs: traceurs, _douilles: douilles, _particules: particules,
  };
}
