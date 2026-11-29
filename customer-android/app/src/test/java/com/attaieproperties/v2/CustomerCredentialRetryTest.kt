package com.attaieproperties.v2

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Test

class CustomerCredentialRetryTest {
    private val previous = FirebaseIdentity("fixture-login", "fixture-user", "old-id", "fixture-refresh", Long.MAX_VALUE, true)
    private val fresh = previous.copy(idToken = "fresh-id")

    @Test fun confirmedInvalidCredentialExpiresOnlyTheRequestingLogin() = runTest {
        val attempted = mutableListOf<String>()
        val expired = mutableListOf<FirebaseIdentity>()
        val invalid = CustomerApiException(401, "AUTH_INVALID", "Sign in again.")
        val result = runCatching {
            requestWithCustomerCredentials(previous, refresh = { assertEquals(previous, it); fresh }, invalidate = { expired.add(it) }) {
                attempted += it.idToken
                throw invalid
            }
        }
        assertSame(invalid, result.exceptionOrNull())
        assertEquals(listOf("old-id", "fresh-id"), attempted)
        assertEquals(listOf(fresh), expired)
    }

    @Test fun temporaryVerificationFailureAfterRefreshPreservesTheSession() = runTest {
        val attempted = mutableListOf<String>()
        val unavailable = CustomerApiException(503, "AUTH_UNAVAILABLE", "Try again.")
        val result = runCatching {
            requestWithCustomerCredentials(previous, refresh = { fresh }, invalidate = { error("Session must stay active.") }) {
                attempted += it.idToken
                if (it == previous) throw CustomerApiException(401, "AUTH_INVALID", "Refresh needed.")
                throw unavailable
            }
        }
        assertSame(unavailable, result.exceptionOrNull())
        assertEquals(listOf("old-id", "fresh-id"), attempted)
    }
}
