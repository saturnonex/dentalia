import { assertSafeMetadata } from '../../src/audit/audit.service.js';

describe('metadata de auditoría', () => {
  it('acepta identificadores y valores no personales', () => {
    expect(() => {
      assertSafeMetadata({ role: 'ADMIN', targetUserId: 'x', changedFields: 'name' });
    }).not.toThrow();
  });

  it.each(['email', 'patientName', 'phone', 'message', 'direccion'])(
    'rechaza la clave %s',
    (key) => {
      expect(() => {
        assertSafeMetadata({ [key]: 'x' });
      }).toThrow(/no permitida/);
    },
  );
});
