/**
 * Nests flat, prefixed columns from a SQL row (e.g. `role_id`, `role_name`)
 * into sub-objects keyed by their prefix (e.g. `{ role: { id, name } }`).
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object|null|undefined} row - Flat row object returned by the SQL driver.
 * @param {string[]} prefixes - Column-name prefixes to nest, e.g. `['role']`.
 * @returns {object|null} The row with matching columns grouped under each prefix,
 * or `null` if `row` is falsy.
 */
export function nestPrefixed(row, prefixes) {
    if (!row) {
        return null;
    }
    const rest = { ...row };
    const nested = {};
    for (const prefix of prefixes) {
        const obj = {};
        for (const key of Object.keys(rest)) {
            if (key.startsWith(`${prefix}_`)) {
                obj[key.slice(prefix.length + 1)] = rest[key];
                delete rest[key];
            }
        }
        nested[prefix] = obj;
    }
    return { ...rest, ...nested };
}
