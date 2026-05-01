import httpx
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

from app.config import get_settings

router = APIRouter(prefix='/billing', tags=['billing'])


class BillingCheckoutIn(BaseModel):
    provider: str = Field(default='stripe')
    mode: str = Field(default='sandbox')
    amount: float = Field(default=10)
    currency: str = Field(default='GBP')
    country: str = Field(default='GB')
    plan: str = Field(default='pro-monthly')


class BillingCheckoutOut(BaseModel):
    ok: bool
    provider: str
    mode: str
    amount: float
    currency: str
    country: str
    plan: str
    checkout_url: str


@router.post('/checkout', response_model=BillingCheckoutOut)
async def start_checkout(payload: BillingCheckoutIn) -> BillingCheckoutOut:
    settings = get_settings()
    provider = (payload.provider or 'stripe').lower()
    mode = (payload.mode or 'sandbox').lower()

    if provider != 'stripe':
        raise HTTPException(status_code=400, detail='Only Stripe is enabled right now.')

    secret_key = settings.stripe_test_secret_key if mode == 'sandbox' else settings.stripe_live_secret_key
    if not secret_key:
        raise HTTPException(
            status_code=400,
            detail=f'Missing Stripe {"test" if mode == "sandbox" else "live"} secret key in backend .env',
        )

    unit_amount = int(round(float(payload.amount) * 100))
    if unit_amount <= 0:
        raise HTTPException(status_code=400, detail='Amount must be greater than zero.')

    form = {
        'mode': 'subscription',
        'success_url': settings.stripe_success_url,
        'cancel_url': settings.stripe_cancel_url,
        'line_items[0][price_data][currency]': payload.currency.lower(),
        'line_items[0][price_data][product_data][name]': 'LawPilot Pro',
        'line_items[0][price_data][recurring][interval]': 'month',
        'line_items[0][price_data][unit_amount]': str(unit_amount),
        'line_items[0][quantity]': '1',
        'metadata[plan]': payload.plan,
        'metadata[country]': payload.country,
        'metadata[mode]': mode,
    }

    headers = {'Authorization': f'Bearer {secret_key}'}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.post('https://api.stripe.com/v1/checkout/sessions', data=form, headers=headers)
            if res.status_code >= 400:
                raise HTTPException(status_code=400, detail=f'Stripe error: {res.text[:200]}')
            data = res.json()
            checkout_url = data.get('url')
            if not checkout_url:
                raise HTTPException(status_code=400, detail='Stripe did not return a checkout URL.')
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail='Failed to create Stripe checkout session.')

    return BillingCheckoutOut(
        ok=True,
        provider=provider,
        mode=mode,
        amount=payload.amount,
        currency=payload.currency,
        country=payload.country,
        plan=payload.plan,
        checkout_url=checkout_url,
    )
