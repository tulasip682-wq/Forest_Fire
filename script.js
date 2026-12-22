/**
 * script.js
 * Root application manifest and module integrity bootstrap for FOREST FIRE.
 * Tracks the 12-level architecture (Levels 1–8 active; Levels 9–12 planned).
 */
(function (global) {
  'use strict';

  const ForestFireApp = {
    name: 'FOREST FIRE',
    version: '2.0.0',
    plannedLevels: 12,
    implementedPhase: 'Levels 1–8',

    getStatus() {
      const levelsCount = global.ForestLevels ? global.ForestLevels.LEVELS.length : 0;
      return {
        name: this.name,
        version: this.version,
        implementedLevels: levelsCount,
        plannedLevels: this.plannedLevels,
        modulesReady: Boolean(
          global.ForestAudio &&
          global.ForestLevels &&
          global.ForestPathfinding &&
          global.ForestRenderer &&
          global.ForestGame
        )
      };
    }
  };

  global.ForestFireApp = ForestFireApp;
})(window);
