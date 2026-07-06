import { callProcedure } from '../../utils/storedProcedure.js';
import { nestPrefixed } from '../../utils/sqlRowMapper.js';

/**
 * Retrieves a paginated list of appointments, with patient and doctor details attached.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Pagination and filter options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {object} [root0.where] - Filter criteria (`patientId`, `doctorId`, `status`, `appointmentDate`).
 * @returns {Promise<object>} `{ appointments, total }`.
 */
export async function findAll({ skip, take, where }) {
    const { patientId, doctorId, status, appointmentDate } = where ?? {};
    const result = await callProcedure('sp_ListAppointments', {
        patientId: patientId ?? null,
        doctorId: doctorId ?? null,
        status: status ?? null,
        date: appointmentDate ?? null,
        skip,
        take
    });
    const appointments = result.recordsets[0].map((r) => nestPrefixed(r, ['patient', 'doctor']));
    return { appointments, total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single appointment by ID, with patient and doctor details attached.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Appointment ID.
 * @returns {Promise<object|null>} The appointment, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetAppointmentById', { id });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}

/**
 * Creates a new appointment record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Appointment data.
 * @returns {Promise<object>} The created appointment, with patient and doctor details attached.
 */
export async function create(data) {
    const { recordset } = await callProcedure('sp_CreateAppointment', {
        patientId: data.patientId,
        doctorId: data.doctorId,
        appointmentDate: data.appointmentDate,
        appointmentTime: data.appointmentTime,
        type: data.type ?? 'OPD',
        notes: data.notes ?? null
    });
    return nestPrefixed(recordset[0], ['patient', 'doctor']);
}

/**
 * Updates an existing appointment record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Appointment ID.
 * @param {object} data - Fields to update.
 * @returns {Promise<object|null>} The updated appointment, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateAppointment', {
        id,
        appointmentDate: data.appointmentDate ?? null,
        appointmentTime: data.appointmentTime ?? null,
        type: data.type ?? null,
        status: data.status ?? null,
        notes: data.notes ?? null
    });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}
