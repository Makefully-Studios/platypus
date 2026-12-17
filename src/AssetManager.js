/**
 * This class is instantiated by Platypus at `platypus.assetCache` to track assets: loading assets needed for particular layers and unloading assets once they're no longer needed.
 *
 * @memberof platypus
 * @class AssetManager
**/
/* global platypus, setTimeout */
import Data from './Data.js';
import DataMap from './DataMap.js';
import PIXIAnimation from './PIXIAnimation.js';
import {Assets} from 'pixi.js';
import {sound} from '@pixi/sound';
import {arrayCache} from './utils/array.js';
import {clearAudioTags} from './utils/audioTags.js';
import {isAudioSrc, loadSoundAsset} from './utils/loadSoundAsset.js';

const
    fn = /^(?:\w+:\/{2}\w+(?:\.\w+)*\/?)?(?:[\/.]*?(?:[^?]+)?\/)?(?:([^\/?]+?)(?:\.(\w+|{\w+(?:,\w+)*}))?)(?:\?\S*)?$/,
    /**
     * Unwrap audio-map clip refs (`'id'`, `['id']`, `{sound:'id'}`) to a path/alias string.
     */
    normalizeAssetRef = function (path) {
        let value = path;

        if (Array.isArray(value)) {
            value = value[0];
        }
        if (value && typeof value === 'object') {
            value = value.soundId ?? value.sound ?? value.src ?? value.alias ?? value.id ?? '';
        }

        return value;
    },
    formatAsset = function (asset) { //TODO: Make this behavior less opaque.
        const
            path = asset.src ?? asset,
            match = path.match(fn);
            
        if (asset.id) {
            platypus.debug.warn(`AssetManager: Use "alias" instead of "id" for asset identification. (${asset.id})`);
        }

        return Data.setUp(
            'alias', asset.alias ?? [asset.id ?? (match ? match[1] : path)],
            'src', path,
            'data', asset.data ?? null
        );
    },
    isRegisteredWithPixi = function (alias, src) {
        return Assets.resolver.hasKey(alias) || (src && src !== alias && Assets.resolver.hasKey(src));
    };

export default class AssetManager {
    constructor () {
        this.assets = DataMap.setUp();
        this.counts = Data.setUp();

        /**
         * Optional jsmediatags-compatible reader. When set, audio assets are fetched once as an
         * ArrayBuffer, tags are read, then the buffer is handed to `@pixi/sound` as `source`
         * (avoids a second network fetch for ID3 and removes the need for a media.file fork).
         *
         * @property tagReader
         * @type {Object|null}
         * @default null
         */
        this.tagReader = null;
    }

    /**
     * This method removes an asset from memory if it's the last needed instance of the asset.
     *
     * @method platypus.AssetManager#delete
     * @param {*} alias
     * @return {Boolean} Returns `true` if asset was removed from asset cache.
     */
    delete (alias) {
        const assets = this.assets;

        if (assets.has(alias)) {
            const counts = this.counts;

            counts[alias] -= 1;
            if (counts[alias] === 0) {
                const asset = assets.get(alias);
                
                if (asset && asset.src) {
                    asset.src = '';
                }
                assets.delete(alias);
                clearAudioTags(alias);
                if (sound.exists(alias)) {
                    sound.remove(alias);
                }
                PIXIAnimation.invalidateTextureSources(alias);
            }

            return !counts[alias];
        } else {
            return false;
        }
    }

    /**
     * Returns a loaded instance of a given asset.
     *
     * @method platypus.AssetManager#get
     * @param {*} alias
     * @return {Object} Returns the asset if defined.
     */
    get (alias) {
        if (this.assets.has(alias)) {
            return this.assets.get(alias);
        }

        const
            fileId = this.getFileId(alias);

        if (fileId !== alias && this.assets.has(fileId)) {
            return this.assets.get(fileId);
        }

        return undefined;
    }

    /**
     * Returns alias for given path.
     *
     * @method platypus.AssetManager#getFileId
     * @param {*} path
     * @return {String} Returns alias generated from path.
     */
    getFileId (path) {
        const value = normalizeAssetRef(path);

        if (typeof value !== 'string') {
            return String(value ?? '');
        }

        const match = value.match(fn);

        return match ? match[1] : value;
    }

    /**
     * Returns whether a given asset is currently loaded by the AssetManager.
     *
     * @method platypus.AssetManager#has
     * @param {*} alias
     * @return {Object} Returns `true` if the asset is loaded and `false` if not.
     */
    has (alias) {
        return this.assets.has(alias);
    }

    /**
     * Sets a mapping between an alias and a loaded asset. If the mapping already exists, simply increment the count for a given alias.
     *
     * @method platypus.AssetManager#set
     * @param {*} alias
     * @param {*} value The loaded asset.
     * @param {Number} count The number of assets needed.
     */
    set (alias, value, count = 1) {
        const
            assets = this.assets,
            counts = this.counts;

        if (assets.has(alias)) {
            counts[alias] += count;
        } else {
            assets.set(alias, value);
            counts[alias] = count;
        }
    }

    /**
     * Loads a list of assets.
     *
     * @method platypus.AssetManager#load
     * @param {Array} list A list of assets to load.
     * @param {Function} one This function is called as each asset is loaded.
     * @param {Function} all This function is called once all assets in the list are loaded.
     */
    async load (list, one, all) {
        const
            counts = this.counts,
            needsLoading = arrayCache.setUp(),
            needsSoundLoad = arrayCache.setUp(),
            needsRelink = arrayCache.setUp(),
            adds = Data.setUp(),
            tagReader = this.tagReader;

        if (platypus.game?.options?.images ?? platypus.game?.options?.audio) {
            platypus.debug.warn('AssetManager: Default asset folders are no longer specified via game options. Include pathing in asset imports.');
        }

        // work-around for Pixi v7 Spine PMA issue https://github.com/pixijs/pixijs/issues/9141
        Assets.setPreferences({
            preferCreateImageBitmap: false,
            preferWorker: false
        });

        for (let i = 0; i < list.length; i++) {
            const
                item = formatAsset(list[i]),
                alias = item.alias?.[0] ?? item.id ?? item.src ?? item;

            if (this.has(alias)) {
                counts[alias] += 1;
            } else if (adds.hasOwnProperty(alias)) {
                adds[alias] += 1;
            } else {
                adds[alias] = 1;
                if (tagReader && isAudioSrc(item.src)) {
                    needsSoundLoad.push(item);
                } else if (isRegisteredWithPixi(alias, item.src)) {
                    needsRelink.push(item);
                } else {
                    needsLoading.push(item);
                }
            }
        }

        for (let i = needsRelink.length - 1; i >= 0; i--) {
            const
                item = needsRelink[i],
                alias = item.alias[0],
                asset = Assets.get(alias) ?? Assets.get(item.src);

            if (asset) {
                this.set(alias, asset, adds[alias]);
                needsRelink.splice(i, 1);
            } else {
                needsLoading.push(item);
                needsRelink.splice(i, 1);
            }
        }

        if (needsSoundLoad.length || needsLoading.length) {
            const
                total = needsSoundLoad.length + needsLoading.length;
            let
                loadedCount = 0;
            const
                reportProgress = () => {
                    if (one) {
                        loadedCount += 1;
                        one(loadedCount / total);
                    }
                };

            if (needsSoundLoad.length) {
                await Promise.all(needsSoundLoad.map(async (asset) => {
                    const
                        alias = asset.alias[0],
                        snd = await loadSoundAsset({
                            alias,
                            src: asset.src,
                            tagReader
                        });

                    this.set(alias, snd, adds[alias]);
                    reportProgress();
                }));
            }

            if (needsLoading.length) {
                // Do this first to pass `data` property if needed
                needsLoading.forEach((asset) => {
                    const
                        alias = asset.alias[0];

                    if (!isRegisteredWithPixi(alias, asset.src)) {
                        Assets.add(asset);
                    }
                });

                const
                    aliases = needsLoading.map((asset) => asset.alias[0]);
                let loadedList = null;

                try {
                    // When mixed with tagged audio loads, drive progress ourselves so counts stay consistent.
                    loadedList = await Assets.load(aliases, needsSoundLoad.length ? undefined : one);
                } catch (batchError) {
                    // One missing file rejects the whole Pixi batch and stalls scene load.
                    platypus.debug.warn('AssetManager: batch load failed; loading assets individually.');
                    loadedList = {};
                    for (let i = 0; i < aliases.length; i++) {
                        try {
                            const single = await Assets.load([aliases[i]]);

                            loadedList[aliases[i]] = single[aliases[i]];
                        } catch (singleError) {
                            platypus.debug.warn('AssetManager: skipped missing asset "' + aliases[i] + '".');
                        }
                        if (one) {
                            one((i + 1) / aliases.length);
                        }
                    }
                }

                aliases.forEach((alias) => {
                    if (loadedList[alias] !== undefined) {
                        this.set(alias, loadedList[alias], adds[alias]);
                    }
                    if (needsSoundLoad.length) {
                        reportProgress();
                    }
                });
            }

            if (all) {
                all();
            }
        } else {
            setTimeout(() => { // To run in same async sequence as above.
                if (one) {
                    one(1);
                }
                if (all) {
                    all();
                }
            }, 1);
        }

        arrayCache.recycle(needsLoading);
        arrayCache.recycle(needsSoundLoad);
        arrayCache.recycle(needsRelink);
    }

    /**
     * Unloads a list of assets. This is identical to passing each item in the list to `.delete()`.
     *
     * @method platypus.AssetManager#unload
     * @param {Array} list A list of assets to unload.
     */
    unload (list) {
        let i = list.length;

        while (i--) {
            this.delete(list[i].alias?.[0] ?? list[i].id ?? list[i]);
        }
    }
}
