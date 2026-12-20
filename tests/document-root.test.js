import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('CLI에서 입력한 환경변수 우선 테스트', () => {
  it('CLI 이미지경로가 환경변수보다 우선된다.', () => {
    assert.fail("구현되지 않음");
  });

  it('CLI 이미지 경로가 환경변수보다 우선되는 경우 실패하는 테스트', () => {
    assert.fail("구현되지 않음");
  });
});

describe('CLI에서 환경변수를 생략한 경우 테스트', () => {
  it('CLI에서 인자가 생략된 경우 환경변수 파일을 읽는다.', () => {
    assert.fail("구현되지 않음");
  });

  it('CLI에서 인자가 생략되었을때 환경변수 파일이 없는 경우', () => {
    assert.fail("구현되지 않음");
  });
});
