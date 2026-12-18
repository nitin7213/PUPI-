import { redirect } from "next/navigation";

/** Admins sign in from the shop's normal sign-in page; this old address just points there. */
export default function LoginPage() {
  redirect("/account");
}
