import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canTransition,
  filterConfiguredRoutes,
  isCurrencyPairEnabled,
} from './config'

test('filtre les pays et réseaux sans modifier la liste source', () => {
  const routes = [
    { country: 'CD', network: 'mtn_cd', currency: 'CDF' },
    { country: 'SN', network: 'paydunya_sn', currency: 'XOF' },
    { country: 'CI', network: 'orange_ci', currency: 'XOF' },
  ]
  assert.deepEqual(
    filterConfiguredRoutes(routes, ['CD', 'CI'], ['paydunya_sn']),
    [routes[0], routes[2]],
  )
  assert.equal(routes.length, 3)
})

test('désactive les trajets de devises différentes sans confirmation explicite', () => {
  assert.equal(isCurrencyPairEnabled('CDF', 'XAF', false), false)
  assert.equal(isCurrencyPairEnabled('XOF', 'XOF', false), true)
  assert.equal(isCurrencyPairEnabled('CDF', 'XAF', true), true)
})

test('n’autorise que les transitions prévues', () => {
  assert.equal(canTransition('created', 'payment_pending'), true)
  assert.equal(canTransition('payment_pending', 'paid'), true)
  assert.equal(canTransition('payment_pending', 'paid_out'), false)
  assert.equal(canTransition('payout_failed', 'manual_settlement'), true)
})
