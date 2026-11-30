import { isValidRuc } from './tax-id';

describe('isValidRuc', () => {
  it('accepts a RUC with a valid prefix and check digit', () => {
    expect(isValidRuc('20131312955')).toBeTrue();
  });

  it('rejects a wrong check digit', () => {
    expect(isValidRuc('20131312956')).toBeFalse();
  });

  it('rejects an invalid prefix, wrong length or non digits', () => {
    expect(isValidRuc('30131312955')).toBeFalse();
    expect(isValidRuc('2013131295')).toBeFalse();
    expect(isValidRuc('2013131295A')).toBeFalse();
    expect(isValidRuc('')).toBeFalse();
    expect(isValidRuc(null)).toBeFalse();
  });
});
