const AUDIO_EXT = /\.(mp3|webm|weba|ogg|wav|m4a)(\?.*)?$/i;

/**
 * Normalize an audio asset path for preload / play.
 * Leaves non-strings, absolute/webpack URLs, and known extensions alone;
 * otherwise appends `.mp3` for bare aliases.
 *
 * @param {*} path
 * @return {*}
 */
export function formatAudioPath (path) {
    if (typeof path !== 'string') {
        return path;
    }
    if (AUDIO_EXT.test(path) || path.includes('/')) {
        return path;
    }

    return `${path}.mp3`;
}

export default formatAudioPath;
