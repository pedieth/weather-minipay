import {test,expect} from "@playwright/test";
const fc={json:{daily:{time:["2026-12-14","2026-12-15","2026-12-16"],temperature_2m_max:[10,11,12],temperature_2m_min:[5,6,7],precipitation_sum:[0,4.2,0.3]}}};
test("no-wallet free path renders",async({page})=>{
 await page.route("**/api/forecast**",r=>r.fulfill(fc));
 await page.goto("/");await expect(page.getByText(/No wallet needed for your free answer/)).toBeVisible();
 await page.fill("#city","London");await page.click("#ask");
 await expect(page.getByText(/likely rain tomorrow in London/)).toBeVisible();
 await expect(page.getByText(/Pay \$0.01 USDT/)).toBeVisible();
});
test("accepts İstanbul with Turkish dotted I",async({page})=>{
 await page.route("**/api/forecast**",r=>r.fulfill(fc));
 await page.goto("/");await page.fill("#city","İstanbul");await page.click("#ask");
 await expect(page.getByText(/likely rain tomorrow in Istanbul/)).toBeVisible();
 await expect(page.locator("#result")).not.toContainText("undefined");
});
test("any city: free answer for a city outside the quick picks",async({page})=>{
 await page.route("**/api/forecast**",r=>r.fulfill({json:{...fc.json,place:{name:"Lagos",label:"Lagos, Nigeria",query:"Lagos, NG"}}}));
 await page.goto("/");await page.fill("#city","lagos");await page.press("#city","Enter");
 await expect(page.getByText(/likely rain tomorrow in Lagos/)).toBeVisible();
 await expect(page.locator("#result")).toContainText("Lagos, Nigeria");
 await expect(page.locator("#city")).toHaveValue("Lagos, NG");
});
test("unknown city shows the agent's hint and charges nothing",async({page})=>{
 await page.route("**/api/forecast**",r=>r.fulfill({status:400,json:{error:'No city called "xyzqq" found. Try "City, Country", for example "Paris, FR".'}}));
 await page.goto("/");await page.fill("#city","xyzqq");await page.click("#ask");
 await expect(page.locator("#status")).toContainText("City, Country");
 await expect(page.getByText(/Get free answer/)).toBeVisible();
});
