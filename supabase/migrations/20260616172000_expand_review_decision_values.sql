alter table public.finance_reviews
drop constraint if exists finance_reviews_review_decision_check;

alter table public.finance_reviews
add constraint finance_reviews_review_decision_check
check (
  review_decision = any (
    array[
      '수용'::text,
      '삭감'::text,
      '증액'::text,
      '거절'::text,
      '추가확인'::text
    ]
  )
);
