'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const file=fs.readFileSync('.github/workflows/guide.yml','utf8');
test('main automatically deploys the checked field guide only',()=>{
  assert.match(file,/push:\s+branches: \[main\]/);
  assert.doesNotMatch(file,/path: site\b|routes\.js|inputs\.publish/);
  const [verify,deploy]=file.split('\n  publish:');
  assert.match(verify,/run: npm test\b/);
  assert.match(verify,/upload-pages-artifact@[a-f0-9]{40}[\s\S]+path: field-guide\b/);
  assert.match(deploy,/needs: verify/);
  assert.match(deploy,/github\.ref == 'refs\/heads\/main'/);
  assert.match(deploy,/deploy-pages@[a-f0-9]{40}/);
  assert.match(deploy,/release\.json/);
  assert.doesNotMatch(verify,/pages: write|id-token: write/);
});
