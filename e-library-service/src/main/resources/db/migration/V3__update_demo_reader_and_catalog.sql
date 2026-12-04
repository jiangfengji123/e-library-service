INSERT INTO library_users (id, display_name) VALUES ('fengji', 'FengJi');
UPDATE loans SET user_id = 'fengji' WHERE user_id = 'alice';
DELETE FROM library_users WHERE id = 'alice';

-- Keep the catalog IDs referenced by both current and returned loans.
UPDATE books AS book
SET title = catalog.title, author = catalog.author, description = catalog.description
FROM (VALUES
    (1, '초수명시대의 평생소득 만들기', '정나라',
        'How to plan a lifetime income using pensions, insurance and investments in an age of longer lives.'),
    (2, '세금을 알아야 연금이 보인다', '김동엽, 이동근',
        'A guide to Korean taxes on pension contributions, investment earnings, withdrawals and inheritance.'),
    (3, '내 퇴직연금의 기본값을 정하다: 퇴직연금 디폴트옵션', '김동엽, 오은미',
        'An introduction to default investment options in Korean retirement pension plans.')
) AS catalog(id, title, author, description)
WHERE book.id = catalog.id;
