import { test, expect } from "@playwright/test";

test("the scheme picker shows the scheme for each way of supply", async ({ page }) => {
  await page.goto("/ru");
  const box = page.locator("#scheme");
  const code = box.getByTestId("scheme-code");
  await expect(code).toHaveText("1С");
  await box.getByText("Да", { exact: true }).click();
  await expect(code).toHaveText("2С");
  await box.getByText("Партию товара").click();
  await expect(code).toHaveText("3С");
  await expect(box.getByRole("radio")).toHaveCount(4);
  await box.getByText("Несколько поставок").click();
  await expect(code).toHaveText("3А");
  await expect(box.getByText("Схемы 3А нет в нашей области аккредитации")).toBeVisible();
  await box.getByText("Одно изделие").click();
  await expect(code).toHaveText("4С");
  await box.getByRole("radio", { name: "Да" }).focus();
  await page.keyboard.press("Space");
  await expect(code).toHaveText("9С");
});
