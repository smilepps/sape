COPY (
  SELECT json_agg(json_build_object(
    'id', a.id,
    'slug', p.slug,
    'title', t.title,
    'seo_title', t.seo_title,
    'seo_description', t.seo_description,
    'excerpt', t.excerpt,
    'image_url', t.image_url,
    'image_alt', t.image_alt,
    'category', t.category,
    'category_label', t.category_label,
    'topic_label', t.topic_label,
    'sections', (
      SELECT json_agg(json_build_object(
        'id', s.id, 'position', s.position,
        'heading', s.heading, 'note', s.note,
        'paragraphs', COALESCE((SELECT json_agg(pp.text ORDER BY pp.position) FROM article_paragraphs pp WHERE pp.section_id = s.id), '[]'::json),
        'items', COALESCE((SELECT json_agg(si.text ORDER BY si.position) FROM article_section_items si WHERE si.section_id = s.id), '[]'::json)
      ) ORDER BY s.position)
      FROM article_sections s WHERE s.article_id = a.id
    ),
    'faqs', (
      SELECT json_agg(json_build_object(
        'id', f.id, 'position', f.position,
        'question', f.question, 'answer', f.answer
      ) ORDER BY f.position)
      FROM article_faqs f WHERE f.article_id = a.id
    )
  ) ORDER BY a.id)
  FROM articles a
  JOIN article_publications p ON p.article_id = a.id
  JOIN article_translations t ON t.article_id = a.id AND t.lang = 'en'
  WHERE a.id IN (17,20,21,22,23,27)
) TO '/tmp/bio6.json';