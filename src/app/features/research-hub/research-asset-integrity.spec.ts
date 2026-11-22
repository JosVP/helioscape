import { describe, expect, it } from 'vitest';
import type { ResearchNode } from '@app/core/models';
import nodesJson from '../../../../public/data/research-tracks.json';

interface AssetFileSystem { existsSync(path: string): boolean; }
// Runtime-only Node import keeps filesystem types out of the browser project.
const fileModule = 'node:fs';
const { existsSync } = await import(fileModule) as AssetFileSystem;

describe('authored research icons and derived locked silhouettes', () => {
  for (const node of nodesJson as unknown as ResearchNode[]) {
    const iconPath = node.iconPath;
    if (!iconPath) continue;
    it(`provides normal and locked icons for ${node.id}`, () => {
      const path = iconPath.replace(/^\//, '');
      expect(existsSync(`public/${path}`), path).toBe(true);
      const silhouette = path.replace(/\.svg$/, '--silhouette.svg');
      expect(existsSync(`public/${silhouette}`), silhouette).toBe(true);
    });
  }
});