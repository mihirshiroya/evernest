import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react-native";
import { App } from "./index";
import * as Secure from "expo-secure-store";
jest.mock("expo", () => ({ registerRootComponent: jest.fn() }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-notifications", () => ({ setNotificationHandler: jest.fn() }));
jest.mock("expo-audio", () => ({
  useAudioPlayer: () => ({}),
  useAudioPlayerStatus: () => ({}),
}));
jest.mock("expo-speech", () => ({ stop: jest.fn() }));
jest.mock("expo-file-system", () => ({}));
jest.mock("expo-web-browser", () => ({}));
jest.mock("expo-crypto", () => ({}));
jest.mock("expo-local-authentication", () => ({}));
jest.mock("expo-sharing", () => ({}));
beforeEach(() => {
  Secure.setItemAsync.mockResolvedValue(undefined);
  global.fetch = jest.fn();
  Secure.getItemAsync.mockResolvedValue(null);
});
const press = async (name) => {
  const node = await screen.findByRole("button", { name });
  await act(async () => {
    fireEvent.press(node);
  });
};
test("senior mode can open medicines and emergency help", async () => {
  Secure.getItemAsync.mockImplementation(async (key) =>
    key === "session" ? "token" : null,
  );
  fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ band: "senior", data: {} }),
  });
  render(<App />);
  await press("Medicines");
  expect(
    await screen.findByRole("header", { name: "Daily reminders" }),
  ).toBeTruthy();
  await press("Help now");
  expect(
    await screen.findByRole("button", { name: "Emergency · 112" }),
  ).toBeEnabled();
});
test("help remains available while profile is loading", async () => {
  Secure.getItemAsync.mockReturnValue(new Promise(() => {}));
  render(<App />);
  await press("Help");
  expect(screen.getByText("Tele-MANAS · 14416")).toBeEnabled();
});
test("language, contrast and age restriction work before account creation", async () => {
  render(<App />);
  await screen.findByText("Date of birth");
  await press("Contrast");
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Contrast", selected: true }),
    ).toBeTruthy(),
  );
  await press("ગુજરાતી");
  await screen.findByText("જન્મ તારીખ");
  fireEvent.changeText(screen.getByLabelText("YYYY-MM-DD"), "2020-01-01");
  await press("આગળ");
  expect(await screen.findByText("આ ઉંમર માટે ઉપલબ્ધ નથી")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});
test("adult tabs render and a very low mood opens immediate support", async () => {
  Secure.getItemAsync.mockImplementation(async (key) =>
    key === "session" ? "token" : null,
  );
  fetch.mockImplementation(async (url) => ({
    ok: true,
    json: async () =>
      url.endsWith("/me")
        ? { band: "adult", data: {} }
        : { items: [], members: [], rev: 1 },
  }));
  render(<App />);
  await press("Explore");
  expect(screen.getByText("Listen")).toBeTruthy();
  await press("Track");
  expect(screen.getByText("Import steps")).toBeTruthy();
  await press("Family");
  expect(screen.getByText("I’m OK")).toBeTruthy();
  await press("Me");
  expect(screen.getByText("Sign out")).toBeTruthy();
  await press("Mind");
  await press("1");
  await press("Save mood");
  expect(screen.getByRole("header", { name: "Support in India" })).toBeTruthy();
});
test("senior medication entry defaults to medicine and bedtime routine completes", async () => {
  Secure.getItemAsync.mockImplementation(async (k) =>
    k === "session" ? "token" : null,
  );
  fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      band: "senior",
      data: { items: [{ id: "bed", time: "22:00", type: 2, log: {} }] },
    }),
  });
  render(<App />);
  await press("Medicines");
  expect(
    screen.getByRole("button", { name: "Medicine", selected: true }),
  ).toBeTruthy();
  await press("Start wind-down");
  expect(screen.getByRole("header", { name: "Dim the lights" })).toBeTruthy();
  await press("Next");
  await press("Next");
  expect(screen.getByRole("header", { name: "Bedtime story" })).toBeTruthy();
  await press("Next");
  await press("Finish routine");
  const saved = fetch.mock.calls.find(([url]) => url.endsWith("/save"));
  expect(Object.values(JSON.parse(saved[1].body).data.items[0].log)).toEqual([
    0,
  ]);
});
