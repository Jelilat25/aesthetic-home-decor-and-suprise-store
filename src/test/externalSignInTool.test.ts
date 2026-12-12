import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it, vi } from 'vitest';

const html = readFileSync('docs/database/order-test.html', 'utf8');
const requestId = '7d2546c7-351b-4e77-8f04-638ec45b64b2';
function setup(status = 200, userId = 'd7124b38-2412-49e3-881f-fd0afe4b1e39') {
  const fetch = vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({access_token:'fictional-session-token',user:{id:userId}})})
    .mockResolvedValue({status,json:async()=>({order_id:'JD-FICTIONAL',request_id:requestId,payment_status:'Pending'})});
  const dom = new JSDOM(html, {runScripts:'dangerously',url:'https://test-tool.example.invalid',beforeParse(window) {
    Object.assign(window,{fetch});
    Object.assign(window.AbortSignal,{timeout:()=>undefined});
  }});
  const doc=dom.window.document;
  const input=(id:string)=>doc.getElementById(id) as HTMLInputElement;
  const button=(id:string)=>doc.getElementById(id) as HTMLButtonElement;
  async function login() {
    input('email').value='fictional@example.invalid';input('password').value='fictional-password';
    doc.getElementById('login')?.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));
    await vi.waitFor(()=>expect(button('signin').disabled).toBe(false));
    input('confirm').checked=true;input('confirm').dispatchEvent(new dom.window.Event('change'));
  }
  return {dom,doc,input,button,fetch,login};
}
describe('standalone external order test safety',()=>{
  it('sends no order before explicit sign-in and acknowledgement, then repeats exactly the fixed request once',async()=>{
    const t=setup();expect(t.button('send').disabled).toBe(true);expect(t.fetch).not.toHaveBeenCalled();
    await t.login();expect(t.input('password').value).toBe('');expect(t.dom.window.localStorage.length).toBe(0);expect(t.dom.window.sessionStorage.length).toBe(0);
    t.button('send').click();await vi.waitFor(()=>expect(t.button('retry').disabled).toBe(false));
    t.button('retry').click();await vi.waitFor(()=>expect(t.button('signin').disabled).toBe(false));
    expect(t.fetch).toHaveBeenCalledTimes(3);
    const first=t.fetch.mock.calls[1];const second=t.fetch.mock.calls[2];
    expect(first[0]).toBe('https://rwawtjrguggfivjcjoyp.supabase.co/functions/v1/place-order');
    expect(first[1].headers.Authorization).toBe('Bearer fictional-session-token');
    expect(second[1].body).toBe(first[1].body);
    expect(JSON.parse(first[1].body)).toMatchObject({request_id:requestId,order:{email:'fictional-order@example.invalid'},items:[{product_id:'orb-table-lamp',quantity:1}]});
    expect(t.doc.body.textContent).not.toContain('fictional-session-token');expect(t.button('retry').disabled).toBe(true);t.dom.window.close();
  });
  it('does not resend or enable duplicate testing after an uncertain HTTP 202 result',async()=>{
    const t=setup(202);await t.login();t.button('send').click();await vi.waitFor(()=>expect(t.button('signin').disabled).toBe(false));
    t.button('send').click();t.button('retry').click();expect(t.fetch).toHaveBeenCalledTimes(2);expect(t.button('retry').disabled).toBe(true);t.dom.window.close();
  });
  it('does not authorize order submission for an account outside the two designated test customers',async()=>{
    const t=setup(200,'fictional-unapproved-user');await t.login();expect(t.button('send').disabled).toBe(true);expect(t.fetch).toHaveBeenCalledTimes(1);t.dom.window.close();
  });
});