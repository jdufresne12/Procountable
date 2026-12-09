"use client"

import { UserButton } from "@clerk/nextjs"
import { Palette } from "lucide-react"
import AppearanceSettings from "@/components/settings/AppearanceSettings"

// Clerk only recognises UserButton.UserProfilePage when UserButton is rendered from a client component.
// Avatar menu: Manage account (with our Appearance page: light / dark / system) and Sign out.
export default function AccountMenu() {
    return (
        <UserButton appearance={{ elements: { avatarBox: "size-9" } }}>
            <UserButton.UserProfilePage label="Appearance" url="appearance" labelIcon={<Palette className="size-4" />}>
                <AppearanceSettings />
            </UserButton.UserProfilePage>
        </UserButton>
    )
}
