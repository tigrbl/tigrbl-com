# Website contact forms

Configure each site's sender, recipient, and domain-scoped CurseMX key independently. The settings are `TIGRBL_COM_CONTACT_FROM`, `TIGRBL_COM_CONTACT_TO`, `TIGRBL_COM_CONTACT_RELAY_KEY`, and the corresponding `TIGRBL_DEV_CONTACT_*` names. Bind keys through the protected deployment environment. Confirm the recipient addresses and verify the sender domains before promotion. Missing settings return HTTP 503.

The staging overlay `compose.contact.yaml` adds the Relay service to the existing site network and gives only that service an outbound bridge. The site proxy forwards the form path, and the application verifies the public host and matching Origin. Add the overlay and settings to the reviewed deployment workflow before promoting this draft. After DNS and TLS verification, verify each recipient with a separately approved test delivery.
